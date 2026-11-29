/** Server-only configuration: Apps Script > Project settings > Script properties.
 * API_BASE_URL (HTTPS origin), API_SHARED_SECRET (optional),
 * ACCOUNT_BASE_URL (optional; defaults to API_BASE_URL),
 * UPSTREAM_ORIGIN (the existing frontend origin allowed by your API),
 * ASSET_REPO (default Xerox-Pro/XeroxYT-NTv7-for-GAS), ASSET_BRANCH (default gas-runtime).
 * Never put these API values into Index.html or a VITE_* variable.
 */
function doGet(e) {
  var stage='CONFIG';
  try {
    var release=GAS_RELEASE_.release,repo=GAS_RELEASE_.repo;
    var base='https://cdn.jsdelivr.net/gh/'+repo+'@'+release.revision+'/gas/web';
    var config=JSON.stringify({base:base,js:base+'/'+release.entry,css:base+'/'+release.css,version:release.entry+':'+release.css+':'+release.serverHash,webAppUrl:ScriptApp.getService().getUrl(),route:e&&e.parameter&&/^\/(?!\/)/.test(e.parameter.route||'')?e.parameter.route:null}).replace(/</g,'\\u003c');
    stage='HTML';
    // Remote HTML is static; replace its one JSON placeholder without a second
    // Apps Script template evaluation inside a dynamically loaded function.
    var marker='<?!= assetConfig ?>';
    if(GAS_INDEX_HTML_.split(marker).length!==2)throw new Error('Invalid HTML placeholder');
    var html=GAS_INDEX_HTML_.replace(marker,function(){return config;});
    var output=HtmlService.createHtmlOutput(html).setTitle('XeroxYT-NTv7 for GAS').addMetaTag('viewport','width=device-width, initial-scale=1');
    // Icon failure must not prevent the application from opening.
    try{output.setFaviconUrl(base+'/app-icons/favicon.png');}catch(_){}
    return output;
  } catch (_) {
    return HtmlService.createHtmlOutput('<!doctype html><html lang="ja"><body><h1>画面を読み込めませんでした</h1><p>GAS_RENDER_'+stage+'：更新後に再読み込みしてください。</p></body></html>').setTitle('XeroxYT-NTv7 for GAS');
  }
}
function gasResult_(status, data, headers) {
  return {status:status,body:JSON.stringify(data),headers:Object.assign({'content-type':'application/json; charset=utf-8','cache-control':'no-store'},headers||{})};
}
function gasOrigin_(value) {
  value=String(value||'').trim().replace(/\/$/,'');
  if(!/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::443)?$/i.test(value))throw new Error('config');
  return value;
}
function gasHash_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,value).map(function(v){return ('0'+((v+256)%256).toString(16)).slice(-2);}).join('');
}
function gasRoute_(path) {
  if(typeof path!=='string'||path.length>12000||!/^\/api\/[A-Za-z0-9_@%./?=&+,:~!-]/.test(path)||/[\\\s#\u0000-\u001f]/.test(path))return false;
  var pathname=path.split('?')[0],decoded;
  try{decoded=decodeURIComponent(pathname);}catch(_){return false;}
  if(/%|\\|\/\/|[\u0000-\u001f]/.test(decoded)||decoded.split('/').some(function(s){return s==='.'||s==='..';}))return false;
  if(/^\/api\/(?:debug|admin|internal|transport-config)(?:\/|$)/.test(decoded)||decoded==='/api/account/cloudflare-session')return false;
  return /^\/api\/(?:account|auth|user|instagram|tiktok|limits|recommendations|trending|search|suggestions|video|channel|channels|home|mix|shorts|shorts-ranking|sync|playlist|playlists|health|config)(?:\/|$)/.test(decoded);
}
function gasHeader_(headers,name) {
  var key=Object.keys(headers||{}).find(function(k){return k.toLowerCase()===name;});return key?headers[key]:null;
}
// Server-only session persistence. Cache eviction must not log users out.
function gasForgetCookie_(key) {
  PropertiesService.getScriptProperties().deleteProperty(key);
  CacheService.getScriptCache().remove(key);
}
function gasStoreCookie_(key,cookie,expires) {
  var value=JSON.stringify({cookie:cookie,expires:expires});
  PropertiesService.getScriptProperties().setProperty(key,value);
  CacheService.getScriptCache().put(key,value,Math.max(1,Math.min(21600,Math.floor((expires-Date.now())/1000))));
}
function gasLoadCookie_(key) {
  var cache=CacheService.getScriptCache(),props=PropertiesService.getScriptProperties();
  var value=cache.get(key)||props.getProperty(key);
  if(!value)return null;
  // Migrate sessions created by the old cache-only implementation once.
  if(/^__Host-xy_session=[a-f0-9]{64}$/.test(value)){
    gasStoreCookie_(key,value,Date.now()+21600000);return value;
  }
  var saved;try{saved=JSON.parse(value);}catch(_){gasForgetCookie_(key);return null;}
  if(!saved||!/^__Host-xy_session=[a-f0-9]{64}$/.test(saved.cookie||'')||!Number.isFinite(saved.expires)||saved.expires<=Date.now()){
    gasForgetCookie_(key);return null;
  }
  cache.put(key,value,Math.max(1,Math.min(21600,Math.floor((saved.expires-Date.now())/1000))));
  return saved.cookie;
}
function gasSaveCookie_(key,responseHeaders) {
  var values=gasHeader_(responseHeaders,'set-cookie');
  if(!values)return;
  (Array.isArray(values)?values:[String(values)]).forEach(function(line){
    var match=/(?:^|,\s*)__Host-xy_session=([a-f0-9]{64}|)(?:;|$)/.exec(line);
    if(!match)return;
    var age=/(?:^|;)\s*Max-Age=(-?\d+)/i.exec(line);
    var date=/(?:^|;)\s*Expires=([^;]+)/i.exec(line);
    var expires=age?Date.now()+Number(age[1])*1000:date?Date.parse(date[1]):Date.now()+21600000;
    if(!match[1]||!Number.isFinite(expires)||expires<=Date.now()){gasForgetCookie_(key);return;}
    // Remove expired records only, leaving API configuration and active sessions intact.
    var props=PropertiesService.getScriptProperties(),all=props.getProperties();
    Object.keys(all).filter(function(name){return /^xyg:[a-f0-9]{64}$/.test(name);}).forEach(function(name){
      try{var record=JSON.parse(all[name]);if(record.expires<=Date.now())gasForgetCookie_(name);}catch(_){}
    });
    gasStoreCookie_(key,'__Host-xy_session='+match[1],expires);
  });
}
function gasSanitize_(value,hidden) {
  if(typeof value==='string'){
    hidden.forEach(function(origin){
      // Redact both URLs and bare hosts; never return encoded upstream links.
      var host=origin.replace(/^https:\/\//,'');
      [origin,origin.replace(/\/$/,''),host,encodeURIComponent(origin),encodeURIComponent(host)].forEach(function(needle){value=value.split(needle).join('[非公開API]');});
    });return value;
  }
  if(Array.isArray(value))return value.map(function(v){return gasSanitize_(v,hidden);});
  if(value&&typeof value==='object'){var out={};Object.keys(value).forEach(function(k){out[gasSanitize_(k,hidden)]=gasSanitize_(value[k],hidden);});return out;}
  return value;
}
// Optional state is bundled into the ordinary GAS RPC, never polled.
function gasJsonResponse_(response){
  try{
    if(!response||response.getResponseCode()!==200)return null;
    if(!/application\/(?:json|[^;]+\+json)/i.test(String(gasHeader_(response.getAllHeaders(),'content-type')||'')))return null;
    var data=JSON.parse(response.getContentText());
    return data&&typeof data==='object'?data:null;
  }catch(_){return null;}
}
function gasRequest(request) {
  try {
    if(!request||!/^[a-f0-9]{64}$/.test(request.session||'')||!gasRoute_(request.path))return gasResult_(400,{error:'通信先が無効です。'});
    var method=String(request.method||'GET').toUpperCase();
    if(request.path==='/api/config/client-release'&&method==='GET'){
      var updateProps=PropertiesService.getScriptProperties(),updateRepo=updateProps.getProperty('ASSET_REPO')||'Xerox-Pro/XeroxYT-NTv7-for-GAS',updateRef=updateProps.getProperty('RUNTIME_REF')||updateProps.getProperty('ASSET_BRANCH')||'gas-runtime';
      CacheService.getScriptCache().remove('xygr:manifest:'+gasHash_(updateRepo+'@'+updateRef));
      request=Object.assign({},request,{path:'/api/account/client-release'});
    }
    if(!/^(GET|HEAD|POST|PUT|PATCH|DELETE)$/.test(method))return gasResult_(405,{error:'この通信方法は使えません。'});
    if(request.body!==null&&request.body!==undefined&&(typeof request.body!=='string'||request.body.length>131072))return gasResult_(413,{error:'送信データが大きすぎます。'});
    var props=PropertiesService.getScriptProperties();
    var api=gasOrigin_(props.getProperty('API_BASE_URL'));
    var account=gasOrigin_(props.getProperty('ACCOUNT_BASE_URL')||api);
    var origin=gasOrigin_(props.getProperty('UPSTREAM_ORIGIN'));
    var target=/^\/api\/account(?:\/|\?|$)/.test(request.path)?account:api;
    var key='xyg:'+gasHash_(request.session+target);
    var headers={'Accept':'application/json','Origin':origin};
    ['content-type','accept-language','x-client-id','x-usage-token','x-client-usage'].forEach(function(name){var v=gasHeader_(request.headers,name);if(typeof v==='string'&&v.length<2048&&!/[\r\n]/.test(v))headers[name]=v;});
    var cookie=gasLoadCookie_(key);if(cookie)headers.Cookie=cookie;
    // The account cookie must also reach auth/user/social routes when origins differ.
    var accountCookie=target===account?cookie:gasLoadCookie_('xyg:'+gasHash_(request.session+account));
    if(accountCookie)headers.Cookie=accountCookie;
    var secret=props.getProperty('API_SHARED_SECRET');if(secret)headers.Authorization='Bearer '+secret;
    if(!['GET','HEAD'].includes(method)&&!/^application\/json(?:;|$)/i.test(headers['content-type']||''))return gasResult_(415,{error:'JSON形式で送信してください。'});
    var options={method:method.toLowerCase(),headers:headers,muteHttpExceptions:true,followRedirects:false,validateHttpsCertificates:true};
    if(!['GET','HEAD'].includes(method)&&request.body!=null)options.payload=request.body;
    var response,sidecar=null;
    var shouldBundle=method==='GET'&&request.sidecar===true&&accountCookie
      &&/^\/api\/(?:recommendations|trending|search|suggestions|video|channel|channels|home|mix|shorts|shorts-ranking|user|playlists|playlist|sync)(?:[/?]|$)/.test(request.path);
    // One metadata request per cached sidecar replaces three upstream status reads.
    // Cached sidecars are isolated by GAS browser session and account origin.
    var sidecarKey=shouldBundle?'xyg:sidecar:'+gasHash_(request.session+account):'';
    if(sidecarKey)try{
      var savedSidecar=CacheService.getScriptCache().get(sidecarKey);
      if(savedSidecar)sidecar=JSON.parse(savedSidecar);
    }catch(_){}
    if(shouldBundle&&!sidecar&&typeof UrlFetchApp.fetchAll==='function'){
      var metaHeaders={'Accept':'application/json','Origin':origin,'Cookie':accountCookie};
      if(secret)metaHeaders.Authorization='Bearer '+secret;
      var metaOptions={method:'get',headers:metaHeaders,muteHttpExceptions:true,followRedirects:false,validateHttpsCertificates:true};
      try{
        var batch=UrlFetchApp.fetchAll([
          Object.assign({url:target+request.path},options),
          Object.assign({url:account+'/api/account/sidecar'},metaOptions)
        ]);
        response=batch[0];
        var metadata=gasJsonResponse_(batch[1]);
        var metadataBanned=false;
        if(batch[1]&&batch[1].getResponseCode()===403){
          try{metadataBanned=JSON.parse(batch[1].getContentText()).code==='ACCOUNT_BANNED';}catch(_){}
        }
        if(metadata||metadataBanned){
          sidecar={capturedAt:Date.now()};
          if(metadataBanned)sidecar.banned=true;
          if(typeof metadata?.mode==='string')sidecar.mode=metadata.mode;
          if(Array.isArray(metadata?.threads))sidecar.threads=metadata.threads.slice(0,16).map(function(t){return {id:t.id,status:t.status,incoming:t.incoming,updatedAt:t.updatedAt,lastMine:t.lastMine,label:t.label};});
          if(Array.isArray(metadata?.rooms))sidecar.rooms=metadata.rooms.slice(0,10).map(function(r){return {id:r.id,status:r.status,lastAt:r.lastAt,lastMine:r.lastMine,name:r.name};});
          try{CacheService.getScriptCache().put(sidecarKey,JSON.stringify(sidecar),60);}catch(_){}
        }
      }catch(_){
        // Optional failures must not prevent video/search data.
        response=UrlFetchApp.fetch(target+request.path,options);
      }
    }else response=UrlFetchApp.fetch(target+request.path,options);
    var status=response.getResponseCode();
    if(status>=300&&status<400)return gasResult_(502,{error:'APIから想定外のリダイレクトが返されました。'});
    var responseHeaders=response.getAllHeaders();
    // Login/session cookie changes are processed before the next RPC can use them.
    if(/^\/api\/account\/(?:login|register|logout|session)(?:\?|$)/.test(request.path)&&status>=200&&status<300)gasSaveCookie_(key,responseHeaders);
    // A failed session check must not erase a recoverable server-side record.
    if(method==='HEAD'||status===204)return gasResult_(status,{});
    if(!/application\/(?:json|[^;]+\+json)/i.test(String(gasHeader_(responseHeaders,'content-type')||'')))return gasResult_(502,{error:'GAS版ではJSON以外の動画・バイナリ中継に対応していません。',code:'GAS_STREAM_UNSUPPORTED'});
    var text=response.getContentText();
    if(text.length>4000000)return gasResult_(413,{error:'応答が大きすぎます。'});
    var data=JSON.parse(text);
    if(request.path==='/api/account/login'&&status===403&&data.code==='ACCOUNT_BANNED')gasSaveCookie_(key,responseHeaders);
    data=gasSanitize_(data,[api,account]);
    if(secret)data=gasSanitize_(data,[secret]);
    var safeHeaders={};
    ['retry-after','x-daily-usage-token'].forEach(function(name){var value=gasHeader_(responseHeaders,name);if(value)safeHeaders[name]=gasSanitize_(String(value),secret?[api,account,secret]:[api,account]);});
    // Newer Workers attach the current mode to the normal response. Prefer
    // that value over the optional, cached metadata from older deployments.
    var mode=gasHeader_(responseHeaders,'x-xeroxyt-account-mode');
    if(accountCookie&&typeof mode==='string'&&/^(off|chaos|chaos2|jelly|spin|quake|zero|mirror|burning|cleaning)$/.test(mode)){
      sidecar=Object.assign({},sidecar,{mode:mode});
    }
    var result=gasResult_(status,data,safeHeaders);
    if(sidecar&&status>=200&&status<300)result.sidecar=gasSanitize_(sidecar,secret?[api,account,secret]:[api,account]);
    return result;
  } catch (_) {
    // Upstream exceptions can contain private URLs, so never send raw exceptions.
    return gasResult_(502,{error:'GASからAPIに接続できませんでした。設定またはAPIの稼働状態を確認してください。',code:'GAS_UPSTREAM_FAILED'});
  }
}
