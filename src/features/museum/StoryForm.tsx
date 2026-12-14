import type { Details } from "./store";

export default function StoryForm({item, saving, onSave, cancel}:{
  item?:Details; saving:boolean; onSave:(details:Details)=>Promise<void>; cancel:()=>void;
}) {
  return <form className="grid gap-4 rounded-3xl bg-[#fffdf7] p-6" onSubmit={e=>{
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const read=(key:keyof Details)=>String(data.get(key)??"").trim();
    if(read("name")) onSave({name:read("name"),date:read("date"),location:read("location"),
      tags:read("tags"),story:read("story"),gratitude:read("gratitude")});
  }}>
    <h2 className="font-serif text-3xl">The story behind it</h2>
    {(["name","date","location","tags","story","gratitude"] as const).map(key=>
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
