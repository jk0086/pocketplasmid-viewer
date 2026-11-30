const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),brand=require('../brand.json');
const xml=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
for(const [folder,label] of [['values',brand.androidEn],['values-zh-rCN',brand.androidZh]]){
  const target=path.join(root,'android/app/src/main/res',folder,'strings.xml');
  fs.mkdirSync(path.dirname(target),{recursive:true});
  const shared=folder==='values'?'    <string name="package_name" translatable="false">org.pocketplasmid.viewer</string>\n    <string name="custom_url_scheme" translatable="false">org.pocketplasmid.viewer</string>\n':'';
  fs.writeFileSync(target,'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">'+xml(label)+'</string>\n    <string name="title_activity_main">@string/app_name</string>\n'+shared+'</resources>\n');
}
const config=path.join(root,'capacitor.config.json'),cfg=JSON.parse(fs.readFileSync(config));cfg.appName=brand.short;fs.writeFileSync(config,JSON.stringify(cfg,null,2)+'\n');
