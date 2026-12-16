import { useId, useState } from "react";
import { readObjectTags } from "./objectTags";
import type { Details } from "./store";

export default function StoryForm({item, saving, onSave, cancel}:{
  item?:Details; saving:boolean; onSave:(details:Details)=>Promise<void>; cancel:()=>void;
}) {
  const tagInput = useId();
  const [tags, setTags] = useState(() => readObjectTags(item?.tags));
  const [draftTag, setDraftTag] = useState("");

  function addTags() {
    setTags(readObjectTags([...tags, draftTag].join(",")));
    setDraftTag("");
  }

  return <form className="grid gap-4 rounded-3xl bg-[#fffdf7] p-6" onReset={() => {
    setTags(readObjectTags(item?.tags));
    setDraftTag("");
  }} onSubmit={e=>{
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const read=(key:keyof Details)=>String(data.get(key)??"").trim();
    if(read("name")) onSave({name:read("name"),date:read("date"),location:read("location"),
      tags:readObjectTags([...tags, draftTag].join(",")).join(", "),story:read("story"),gratitude:read("gratitude")});
  }}>
    <h2 className="font-serif text-3xl">The story behind it</h2>
    {(["name","date","location","tags","story","gratitude"] as const).map(key=>
      key === "tags" ? <div key={key} className="grid gap-2 text-sm">
        <label htmlFor={tagInput}>Tags (optional)</label>
        {!!tags.length && <ul className="flex flex-wrap gap-1.5" aria-label="Added tags">
          {tags.map(tag => <li key={tag}>
            <button type="button" className="max-w-full break-words rounded-sm border border-[#b6a98e] bg-[#eeeadd] px-2 py-1"
              aria-label={`Remove tag ${tag}`} disabled={saving}
              onClick={() => setTags(tags.filter(value => value !== tag))}>{tag} <span aria-hidden="true">×</span></button>
          </li>)}
        </ul>}
        <div className="flex min-w-0 gap-2">
          <input id={tagInput} value={draftTag} placeholder="New tag" disabled={saving} maxLength={120}
            className="min-w-0 flex-1 rounded-xl border border-black/20 px-3 py-2"
            onChange={event => setDraftTag(event.currentTarget.value)}
            onKeyDown={event => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || !draftTag.trim()) return;
              event.preventDefault();
              addTags();
            }}/>
          <button type="button" disabled={saving || !draftTag.trim()} onClick={addTags}
            className="shrink-0 rounded-xl border border-black/20 px-3 py-2 disabled:opacity-45">Add tag</button>
        </div>
      </div> :
      <label key={key} className="grid gap-1 text-sm">
        {key==="date"?"Acquired date":key[0].toUpperCase()+key.slice(1)}{key==="name"?" *":" (optional)"}
        {key==="story"||key==="gratitude"?
          <textarea rows={key==="story"?4:2} name={key} defaultValue={item?.[key]} className="rounded-xl border border-black/20 p-3"
            placeholder={key==="story"?"What makes this worth keeping?":"Who or what are you grateful for?"}/>:
          <input name={key} defaultValue={item?.[key]} required={key==="name"} pattern={key==="name"?".*\\S.*":undefined}
            maxLength={120} className="rounded-xl border border-black/20 p-3"/>}
      </label>)}
    <button className="primary" disabled={saving}>{saving?"Saving…":item?"Save changes":"Save to my museum"}</button>
    <button type="button" onClick={cancel} disabled={saving}>Cancel</button>
  </form>;
}
