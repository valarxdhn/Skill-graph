"use client";

import { useState } from "react";
import StudentAvatar from "../../components/common/StudentAvatar.jsx";
import { avatarGroups, avatarNames, resolveAvatar } from "../../lib/avatars.js";
import useApp from "../../hooks/useApp.js";

export default function AvatarPicker() {
  const {profile, updateProfile, storageError}=useApp();
  const saved=resolveAvatar(profile.avatarId);
  const [draft,setDraft]=useState(saved);
  const [category,setCategory]=useState(()=>Object.keys(avatarGroups).find(key=>Object.hasOwn(avatarGroups[key],saved)));
  const [message,setMessage]=useState("");
  function cancel() {
    setDraft(saved);
    setCategory(Object.keys(avatarGroups).find(key=>Object.hasOwn(avatarGroups[key],saved)));
    setMessage("");
  }
  return <section className="profile-card profile-section avatar-picker" aria-labelledby="avatar-title">
    <h2 id="avatar-title">Profile Avatar</h2>
    <div className="avatar-preview"><StudentAvatar id={draft} size={64}/><div><strong>{avatarNames[draft]}</strong><p>{draft===saved?"Current avatar":"Selection preview"}</p></div></div>
    <div className="avatar-categories" role="group" aria-label="Avatar categories">{Object.keys(avatarGroups).map(key=><button type="button" key={key} aria-pressed={category===key} onClick={()=>setCategory(key)}>{key}</button>)}</div>
    <fieldset><legend className="sr-only">{category} avatars</legend><div className="avatar-grid">{Object.entries(avatarGroups[category]).map(([id,name])=><label key={id}>
      <input type="radio" name="avatar" checked={draft===id} onChange={()=>{setDraft(id);setMessage("")}}/><StudentAvatar id={id} size={54}/><span>{name}</span>
    </label>)}</div></fieldset>
    {draft!==saved && <div className="avatar-buttons"><button className="study-primary" onClick={()=>{updateProfile({avatarId:draft});setMessage("Avatar saved.")}}>Save Avatar</button><button className="study-secondary" onClick={cancel}>Cancel</button></div>}
    <span role="status">{message && (storageError ? "Avatar updated for this visit. Browser storage is unavailable." : message)}</span>
  </section>;
}
