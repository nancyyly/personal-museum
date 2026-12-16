import { createHmac, timingSafeEqual } from "node:crypto";

const error = (message: string, status = 400) => Response.json({ error: message }, { status });
const sign = (value: string, secret: string) =>
  createHmac("sha256", secret).update(value).digest("hex");

function diagnose(stage: string, cause: unknown) {
  let reason = "Unexpected Tripo response";
  if (cause instanceof Error) {
    const code = (cause.cause as {code?:string} | undefined)?.code;
    if (cause.name === "TimeoutError") reason = "Request timed out";
    else if (typeof code === "string" && /^[A-Z0-9_]{2,64}$/.test(code)) reason = "Network error " + code;
    else if (/^HTTP \d{3}(, Tripo -?\d+)?$/.test(cause.message)) reason = cause.message;
  }
  console.warn("[Tripo]", stage, reason);
  return stage + ": " + reason + ".";
}

async function tripo(path: string, key: string, body?: FormData | string) {
  const response = await fetch("https://openapi.tripo3d.ai/v3/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + key,
      ...(typeof body === "string" ? { "Content-Type": "application/json" } : {}),
    },
    body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.code !== 0 || !result?.data) {
    const code = Number.isInteger(result?.code) ? ", Tripo " + result.code : "";
    throw new Error("HTTP " + response.status + code);
  }
  return result.data;
}

export async function POST(request: Request) {
  const key = process.env.TRIPO_API_KEY;
  const secret = process.env.STUDIO_ACCESS_CODE;
  if (!key || !secret || secret.length < 16) return error("Generation is disabled on this server.", 503);
  const ticket = request.headers.get("x-task");
  if (ticket) {
    const [id, signature] = ticket.split(".");
    if (!/^[\w-]{1,128}$/.test(id) || signature !== sign("task:"+id, secret)) return error("Invalid task access.", 403);
    try {
      const task = await tripo("tasks/" + id, key);
      if (task.status === "success") {
        const url = task.output?.model_url;
        if (typeof url !== "string" || !url.startsWith("https://")) return error("No model available. Check Tripo for expired files.", 410);
        if (request.headers.get("x-preview") === "glb") {
          const asset = new URL(url);
          if (asset.origin !== "https://openapi-dl.data.tripo3d.com" || asset.username || asset.password) {
            return error("Download the GLB and open it locally.", 422);
          }
          const model = await fetch(asset, {
            cache: "no-store", redirect: "error",
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(120000)]),
          });
          if (!model.ok || !model.body) return error("Preview download failed.", 502);
          return new Response(model.body, { headers: {
            "Content-Type": "model/gltf-binary", "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          }});
        }
        return Response.json({ url });
      }
      if (["queued", "running", "pending", "processing"].includes(task.status)) {
        return Response.json({ status: task.status, progress: task.progress });
      }
      return error("Generation stopped. Check this task in Tripo.", 422);
    } catch (cause) {
      return error(diagnose("Task status", cause) + " Resume to check again.", 502);
    }
  }
  const code = request.headers.get("x-studio-code") ?? "";
  if (!timingSafeEqual(Buffer.from(sign(code, secret)), Buffer.from(sign(secret, secret)))) return error("Incorrect studio code.", 403);
  if (request.headers.get("x-check") === "balance") {
    try {
      const account = await tripo("account/balance", key);
      if (!Number.isFinite(account.balance)) return error("Balance unavailable.",502);
      return Response.json({balance: account.balance, frozen: account.frozen});
    } catch (cause) {
      return error(diagnose("Balance check",cause),502);
    }
  }
  const existing = request.headers.get("x-resume-id");
  if (existing !== null) {
    if (!/^[\w-]{1,128}$/.test(existing)) return error("Enter a valid Tripo task ID.");
    return Response.json({ ticket: existing + "." + sign("task:"+existing, secret) });
  }
  if (request.headers.get("x-confirm") !== "generate") return error("Confirm credit use first.");
  const type = request.headers.get("content-type") ?? "";
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 4 * 4194304 + 8192) return error("Choose photos up to 4 MB each.", 413);
  const views = ["front", "left", "back", "right"] as const;
  let images: {view: typeof views[number]; blob: Blob}[];
  let texture = true;
  let pbr = true;
  try {
    if (type.startsWith("multipart/form-data;")) {
      const form = await request.formData();
      images = views.flatMap(view => {
        const blob = form.get(view);
        return blob instanceof Blob ? [{view, blob}] : [];
      });
      texture = form.get("texture") !== "false";
      pbr = texture && form.get("pbr") !== "false";
    } else {
      images = [{view: "front", blob: new Blob([await request.arrayBuffer()], {type})}];
    }
    if (images[0]?.view !== "front") return error("Choose a front photo.");
    for (const {blob} of images) {
      if (!["image/png", "image/jpeg"].includes(blob.type) || !blob.size || blob.size > 4194304) {
        return error("Choose PNG or JPEG photos up to 4 MB each.");
      }
      const signature = Buffer.from(await blob.slice(0, blob.type === "image/png" ? 8 : 3).arrayBuffer());
      if (signature.toString("hex") !== (blob.type === "image/png" ? "89504e470d0a1a0a" : "ffd8ff")) {
        return error("Invalid image.");
      }
    }
  } catch {
    return error("Unable to read the photos.");
  }
  let creating = false;
  try {
    const inputs = await Promise.all(images.map(async ({view, blob}) => {
      const form = new FormData();
      form.append("file", blob, `${view}.${blob.type === "image/png" ? "png" : "jpg"}`);
      const upload = await tripo("files", key, form);
      if (!upload.file_token) throw new Error("Upload failed");
      return {[view]: upload.file_token};
    }));
    const multiview = inputs.length > 1;
    creating = true;
    const task = await tripo(multiview ? "generation/multiview-to-model" : "generation/image-to-model", key, JSON.stringify({
      ...(multiview ? {inputs} : {input: inputs[0].front}),
      model: "v3.5-20261108", texture, pbr,
    }));
    if (!task.task_id) throw new Error();
    return Response.json({ ticket: task.task_id + "." + sign("task:"+task.task_id, secret) });
  } catch (cause) {
    const detail = diagnose(creating ? "Create model" : "Upload", cause);
    if (!creating) return error(detail + " No generation request was sent.", 502);
    return Response.json({ uncertain: true, error: detail + " Check Tripo history before retrying." }, {status:502});
  }
}
