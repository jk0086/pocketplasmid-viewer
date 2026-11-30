import React,{useState} from 'react';
import {Capacitor,registerPlugin} from '@capacitor/core';
import brand from '../brand.json';
import pkg from '../package.json';
import {clearRecentFiles} from './recent.js';
import {copyText} from './query.js';
import notices from './third-party.txt?raw';

const Documents=registerPlugin('Documents');

export function ReleaseInfo({lang,onClear}){
  const zh=lang==='zh', [section,setSection]=useState(''),[feedback,setFeedback]=useState(''),[status,setStatus]=useState('');
  const tr=(en,cn)=>zh?cn:en;
  const sections=[['privacy',tr('Privacy policy','隐私政策')],['licenses',tr('Open-source licenses','开源许可证')],['feedback',tr('Feedback','意见反馈')],['history',tr('Clear recent files','清除最近记录')]];
  async function erase(){
    try{await clearRecentFiles();onClear();setSection('');setStatus(tr('Recent files cleared.','最近打开记录已清除。'));}
    catch{setStatus(tr('Could not clear recent files. Try again.','清除失败，请重试。'));}
  }
  async function share(){
    const text=brand.short+' '+pkg.version+'\n'+feedback.trim();
    try{
      if(Capacitor.isNativePlatform()){await Documents.shareFeedback({text,title:tr('Share feedback','分享反馈')});}
      else setStatus(await copyText(text)?tr('Feedback copied.','反馈已复制。'):tr('Select the text to copy.','请选中文字复制。'));
    }catch{setStatus(tr('Could not open the share menu.','无法打开系统分享菜单。'));}
  }
  return <section className="releaseInfo"><h2>{tr('About','关于软件')}</h2><p>{zh?brand.androidZh:brand.short} · {pkg.version}</p>
    <div className="infoButtons">{sections.map(([id,label])=><button key={id} aria-expanded={section===id} onClick={()=>{setSection(section===id?'':id);setStatus('');}}>{label}</button>)}</div>
    {section==='privacy'&&<div><h3>{tr('How your files are handled','文件如何处理')}</h3><p>{tr('Files and pasted sequences are processed on this device. The five most recent entries include a local copy of the input so you can reopen them offline. Clear recent files removes these copies. Your original files and language choice are preserved.','文件与粘贴的序列均在本机处理。最近五条记录保存输入内容的本地副本，方便离线重新打开。清除最近记录会删除这些副本，并保留原文件和语言偏好。')}</p><p>{tr('There are no accounts, ads, analytics or developer uploads. Copy uses the system clipboard. Feedback opens the Android share menu only when you choose it. Only the version and your typed message are included. The selected recipient handles what you send. Android backup is disabled for this app.','应用无账号、广告或统计，也不会向开发者上传文件。复制操作使用系统剪贴板。主动分享反馈时，系统仅收到版本与您填写的文字，由您选择接收方。应用已关闭 Android 自动备份。')}</p></div>}
    {section==='licenses'&&<pre className="licenseText">{notices}</pre>}
    {section==='feedback'&&<div><label>{tr('Describe a problem or suggestion','描述问题或建议')}<textarea value={feedback} maxLength={1800} onChange={e=>setFeedback(e.target.value)}/></label><small>{tr('Use the store support contact when available. Omit filenames, sequence data and personal details.','可通过商店开发者联系方式反馈。请省略文件名、序列和个人信息。')}</small><button disabled={!feedback.trim()} onClick={share}>{tr('Share feedback','分享反馈')}</button></div>}
    {section==='history'&&<div><p>{tr('Delete the saved file copies from this library? This action cannot be undone.','删除本机资料库中保存的最近文件副本？此操作无法撤销。')}</p><button onClick={erase}>{tr('Delete saved copies','删除记录副本')}</button><button onClick={()=>setSection('')}>{tr('Cancel','取消')}</button></div>}
    {status&&<p role="status">{status}</p>}</section>;
}
