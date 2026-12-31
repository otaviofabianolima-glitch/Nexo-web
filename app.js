const STORAGE_KEY = "nexo.posts.v2";
const REPORTS_KEY = "nexo.reports.v1";
const MAX_POSTS = 100;
const CATEGORIES = ["Ajuda", "Oportunidade", "Aprendizado", "Serviço"];
const demoPosts = [
  {id:"demo-1",type:"Ajuda",title:"Exemplo: doação de roupas",description:"Exemplo demonstrativo de como uma pessoa pode oferecer roupas em bom estado para quem precisa.",city:"Exemplo de cidade",contact:"",createdAt:Date.now()-3600000,author_id:null},
  {id:"demo-2",type:"Oportunidade",title:"Exemplo: oportunidade de trabalho",description:"Exemplo demonstrativo de uma publicação de oportunidade. Esta não é uma vaga real.",city:"Sua região",contact:"",createdAt:Date.now()-7200000,author_id:null},
  {id:"demo-3",type:"Aprendizado",title:"Exemplo: ensinar informática básica",description:"Exemplo demonstrativo de compartilhamento de conhecimento sobre celular, e-mail e internet.",city:"Online",contact:"",createdAt:Date.now()-86400000,author_id:null}
];
let activeFilter = "Todos";
let posts = loadPosts();
let supabaseClient = null;
let currentUser = null;
let connectedMode = false;
let selectedConversation = null;
let conversations = [];
const $ = (selector) => document.querySelector(selector);
const grid = $("#post-grid");
const dialog = $("#post-dialog");
const form = $("#post-form");
const toast = $("#toast");
const connectionStatus = $("#connection-status");
const authForm = $("#auth-form");
$("#year").textContent = new Date().getFullYear();

function validPost(post) {
  return post && typeof post === "object" && typeof post.id === "string" &&
    typeof post.title === "string" && typeof post.description === "string" &&
    CATEGORIES.includes(post.type) && typeof post.city === "string" && typeof (post.country ?? "") === "string" &&
    Number.isFinite(post.createdAt) && post.title.length <= 75 &&
    post.description.length <= 500 && post.city.length <= 50;
}
function loadPosts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return demoPosts;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter(validPost).slice(0, MAX_POSTS) : demoPosts;
  } catch { return demoPosts; }
}
function savePosts() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(posts.slice(0, MAX_POSTS))); }
  catch { showToast("Não foi possível salvar neste navegador."); }
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function dateLabel(timestamp) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat(navigator.language || "en",{day:"2-digit",month:"short"}).format(date);
}
function typeClass(type) {
  return ({Oportunidade:"opportunity",Aprendizado:"learning",Serviço:"service"})[type] || "";
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3200);
}
function openDialog() { dialog.showModal(); }
function closeDialog() { dialog.close(); }

function render() {
  const query = $("#search").value.trim().toLocaleLowerCase("pt-BR");
  const visible = posts.filter(post =>
    (activeFilter === "Todos" || post.type === activeFilter) &&
    [post.title,post.description,post.city,post.country || "",post.type].join(" ").toLocaleLowerCase("pt-BR").includes(query)
  );
  grid.innerHTML = visible.map(post => {
    const own = currentUser && post.author_id === currentUser.id;
    const messageAction = connectedMode
      ? (own ? "" : `<button class="post-contact" type="button" data-message-post="${escapeHTML(post.id)}" data-author="${escapeHTML(post.author_id || "")}">Enviar mensagem ↗</button>`)
      : `<button class="post-contact" type="button" data-demo-message>Conversar ↗</button>`;
    return `<article class="post-card">
      <div class="post-top"><span class="tag ${typeClass(post.type)}">${escapeHTML(post.type.toUpperCase())}</span><time class="post-date">${dateLabel(post.createdAt)}</time></div>
      <h3>${escapeHTML(post.title)}</h3><p>${escapeHTML(post.description)}</p>
      <div class="post-bottom"><span>⌖ ${escapeHTML([post.city,post.country].filter(Boolean).join(", ") || "Location not specified")}</span>${messageAction}</div>
      <div class="post-report-row"><button class="post-report" type="button" data-report="${escapeHTML(post.id)}" aria-label="Denunciar publicação: ${escapeHTML(post.title)}">Denunciar</button></div>
    </article>`;
  }).join("");
  $("#post-count").textContent = `${visible.length} ${visible.length === 1 ? "publicação encontrada" : "publicações encontradas"}`;
  $("#empty-state").hidden = visible.length !== 0;
  grid.hidden = visible.length === 0;
}
function setAccountUI() {
  $("#board-mode-label").textContent = connectedMode ? "Mural compartilhado" : "Demonstração local";
  $("#logout-button").hidden = !currentUser;
  $("#auth-submit").hidden = !!currentUser;
  $("#signup-button").hidden = !!currentUser;
  $("#signup-name-wrap").hidden = !!currentUser;
  $("#auth-email").disabled = !!currentUser;
  $("#auth-password").disabled = !!currentUser;
  $("#auth-user").textContent = currentUser ? `Conectado: ${currentUser.email || "conta NEXO"}` : "Você ainda não entrou.";
  $("#mensagens").hidden = !connectedMode || !currentUser;
  $("#moderation").hidden = !currentUser || currentUser.app_metadata?.role !== "admin";
  render();
}
async function loadSharedPosts() {
  const {data,error} = await supabaseClient.from("posts")
    .select("id,author_id,category,title,body,city,country,created_at")
    .eq("status","published").order("created_at",{ascending:false}).limit(100);
  if (error) { posts=[]; render(); showToast("Não foi possível carregar o mural compartilhado."); return; }
  posts = (data || []).map(p => ({
    id:p.id,author_id:p.author_id,type:p.category,title:p.title,description:p.body,
    city:p.city || "",country:p.country || "",createdAt:new Date(p.created_at).getTime()
  }));
  render();
}
function messageQueryFor(otherId, postId) {
  return supabaseClient.from("messages")
    .select("id,post_id,sender_id,recipient_id,body,created_at,sender:profiles!messages_sender_id_fkey(display_name),recipient:profiles!messages_recipient_id_fkey(display_name)")
    .eq("post_id",postId)
    .or(`and(sender_id.eq.${currentUser.id},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${currentUser.id})`)
    .order("created_at",{ascending:true}).limit(100);
}
async function loadInbox() {
  if (!connectedMode || !currentUser) return;
  const {data,error} = await supabaseClient.from("messages")
    .select("id,post_id,sender_id,recipient_id,body,created_at,sender:profiles!messages_sender_id_fkey(display_name),recipient:profiles!messages_recipient_id_fkey(display_name)")
    .or(`sender_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`)
    .order("created_at",{ascending:false}).limit(100);
  if (error) { $("#inbox-list").innerHTML = '<p class="inbox-empty">Não foi possível carregar as conversas.</p>'; return; }
  const grouped = new Map();
  (data || []).forEach(message => {
    const otherId = message.sender_id === currentUser.id ? message.recipient_id : message.sender_id;
    const otherProfile = message.sender_id === currentUser.id ? message.recipient : message.sender;
    const key = `${otherId}:${message.post_id || "none"}`;
    if (!grouped.has(key)) grouped.set(key,{otherId,postId:message.post_id,name:otherProfile?.display_name || "Membro NEXO",last:message});
  });
  conversations = [...grouped.values()];
  $("#inbox-list").innerHTML = conversations.length ? conversations.map((item,index) =>
    `<button class="inbox-item ${selectedConversation?.otherId===item.otherId && selectedConversation?.postId===item.postId ? "active" : ""}" type="button" data-conversation="${index}">
      <b>${escapeHTML(item.name)}</b><span>${escapeHTML(item.last.body.slice(0,76))}</span><small>${dateLabel(new Date(item.last.created_at).getTime())}</small>
    </button>`
  ).join("") : '<p class="inbox-empty">Ainda não há conversas. Envie uma mensagem por uma publicação do mural.</p>';
  if (selectedConversation) await openConversation(selectedConversation.otherId,selectedConversation.postId,selectedConversation.name,false);
}
async function openConversation(otherId,postId,name,refresh=true) {
  if (!postId) { showToast("Esta conversa não tem uma publicação vinculada."); return; }
  selectedConversation = {otherId,postId,name};
  const {data,error} = await messageQueryFor(otherId,postId);
  if (error) { showToast("Não foi possível abrir a conversa."); return; }
  const {data:ownBlock}=await supabaseClient.from("blocks").select("blocked_id")
    .eq("blocker_id",currentUser.id).eq("blocked_id",otherId).maybeSingle();
  const isBlocked=!!ownBlock;
  $("#conversation").innerHTML = `
    <div class="conversation-head"><div><b>${escapeHTML(name)}</b><small>Conversa privada do NEXO</small></div><button class="button button-ghost button-small" type="button" id="block-user">${isBlocked?"Desbloquear":"Bloquear"}</button></div>
    <div class="message-list" id="message-list">${(data || []).map(m => `<div class="message-bubble ${m.sender_id===currentUser.id ? "mine" : "theirs"}"><p>${escapeHTML(m.body)}</p><small>${new Date(m.created_at).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}</small></div>`).join("") || '<p class="inbox-empty">Comece a conversa com respeito e cuidado.</p>'}</div>
    <form class="message-compose" id="message-compose"><label class="sr-only" for="message-body">Sua mensagem</label><textarea id="message-body" maxlength="2000" rows="2" required ${isBlocked?"disabled":""} placeholder="${isBlocked?"Desbloqueie para enviar mensagens":"Escreva sua mensagem..."}"></textarea><button class="button" type="submit" ${isBlocked?"disabled":""}>Enviar</button></form>
    <p class="conversation-note">Não compartilhe senhas, documentos ou dados bancários.</p>`;
  $("#block-user").addEventListener("click",() => toggleBlock(otherId,name,isBlocked));
  $("#message-compose").addEventListener("submit",sendMessage);
  const list=$("#message-list"); if(list) list.scrollTop=list.scrollHeight;
  if(refresh) $("#inbox-list").querySelectorAll(".inbox-item").forEach((el,i)=>el.classList.toggle("active",conversations[i]?.otherId===otherId && conversations[i]?.postId===postId));
}
async function sendMessage(event) {
  event.preventDefault();
  if (!selectedConversation || !currentUser) return;
  const body=$("#message-body").value.trim();
  if (!body || body.length>2000) return;
  const {error}=await supabaseClient.from("messages").insert({
    post_id:selectedConversation.postId,sender_id:currentUser.id,
    recipient_id:selectedConversation.otherId,body
  });
  if (error) { showToast("Mensagem não enviada. A pessoa pode ter bloqueado esta conversa."); return; }
  $("#message-body").value="";
  await openConversation(selectedConversation.otherId,selectedConversation.postId,selectedConversation.name);
  await loadInbox();
}
async function toggleBlock(userId,name,isBlocked) {
  const question=isBlocked?`Desbloquear ${name}?`:`Bloquear ${name}? Novas mensagens entre vocês serão impedidas.`;
  if(!confirm(question))return;
  const result=isBlocked
    ? await supabaseClient.from("blocks").delete().eq("blocker_id",currentUser.id).eq("blocked_id",userId)
    : await supabaseClient.from("blocks").insert({blocker_id:currentUser.id,blocked_id:userId});
  if(result.error){showToast(isBlocked?"Não foi possível desbloquear.":"Não foi possível bloquear.");return;}
  showToast(isBlocked?"Pessoa desbloqueada.":"Pessoa bloqueada.");
  if(selectedConversation)await openConversation(selectedConversation.otherId,selectedConversation.postId,selectedConversation.name);
}
async function reportPost(postId) {
  const reason=prompt("Conte brevemente por que deseja denunciar esta publicação (5 a 500 caracteres):");
  if(reason===null)return;
  const clean=reason.trim();
  if(clean.length<5||clean.length>500){showToast("A justificativa deve ter entre 5 e 500 caracteres.");return;}
  if(!connectedMode){showToast("Denúncias reais ficam disponíveis quando o banco for configurado. Esta demonstração não envia denúncias.");return;}
  if(!currentUser){showToast("Entre na sua conta para enviar uma denúncia.");return;}
  const {error}=await supabaseClient.from("reports").insert({reporter_id:currentUser.id,post_id:postId,reason:clean});
  showToast(error?"Não foi possível enviar a denúncia.":"Denúncia enviada para análise.");
}
async function loadModeration() {
  if(currentUser?.app_metadata?.role!=="admin")return;
  const {data,error}=await supabaseClient.from("reports")
    .select("id,post_id,reason,status,created_at,reporter:profiles!reports_reporter_id_fkey(display_name),post:posts!reports_post_id_fkey(title)")
    .order("created_at",{ascending:false}).limit(100);
  if(error){$("#moderation-list").textContent="Não foi possível carregar as denúncias.";return;}
  $("#moderation-list").innerHTML=(data||[]).map(r=>`
    <article class="report-card"><div><b>${escapeHTML(r.post?.title||"Publicação removida")}</b><p>${escapeHTML(r.reason)}</p><small>Denunciante: ${escapeHTML(r.reporter?.display_name||"Membro")} · ${escapeHTML(r.status)}</small></div>
    <div class="report-actions"><button class="button button-small" data-report-status="${escapeHTML(r.id)}" data-status="reviewing">Em análise</button><button class="button button-small button-ghost" data-report-status="${escapeHTML(r.id)}" data-status="resolved">Resolver</button><button class="button button-small button-ghost" data-hide-post="${escapeHTML(r.post_id)}">Ocultar publicação</button></div></article>`).join("") || '<p class="inbox-empty">Nenhuma denúncia registrada.</p>';
}
async function initializeBackend() {
  const cfg=window.NEXO_SUPABASE_CONFIG;
  if(!cfg?.url || !cfg?.anonKey || !window.supabase?.createClient) {
    connectionStatus.textContent="Modo demonstração local. Para contas, mensagens e mural compartilhado, o administrador precisa conectar o Supabase.";
    setAccountUI(); return;
  }
  try {
    supabaseClient=window.supabase.createClient(cfg.url,cfg.anonKey);
    connectedMode=true;
    connectionStatus.textContent="Conectando ao banco seguro do NEXO…";
    const {data:{session},error}=await supabaseClient.auth.getSession();
    if(error)throw error;
    currentUser=session?.user||null;
    setAccountUI();
    connectionStatus.textContent="Banco conectado. O mural e as conversas usam o servidor compartilhado.";
    await loadSharedPosts();
    if(currentUser){await loadInbox();await loadModeration();}
    supabaseClient.auth.onAuthStateChange((_event,nextSession)=>{
      currentUser=nextSession?.user||null;
      setAccountUI();
      setTimeout(async()=>{await loadSharedPosts();if(currentUser){await loadInbox();await loadModeration();}else{$("#inbox-list").innerHTML='<p class="inbox-empty">Entre na sua conta para ver suas conversas.</p>';}},0);
    });
  } catch(error) {
    connectedMode=false;currentUser=null;setAccountUI();
    connectionStatus.textContent="Não foi possível conectar. Confira a URL, a chave pública e o SQL do Supabase.";
    console.error("NEXO backend:",error);
  }
}

["#open-post-top","#open-post-hero","#open-post-board","#empty-create"].forEach(id=>$(id).addEventListener("click",openDialog));
$("#close-dialog").addEventListener("click",closeDialog);
$("#cancel-dialog").addEventListener("click",closeDialog);
dialog.addEventListener("click",event=>{if(event.target===dialog)closeDialog();});
document.querySelectorAll(".filter").forEach(button=>button.addEventListener("click",()=>{
  activeFilter=button.dataset.filter;
  document.querySelectorAll(".filter").forEach(item=>item.classList.toggle("active",item===button));
  render();
}));
$("#search").addEventListener("input",render);
grid.addEventListener("click",async event=>{
  const report=event.target.closest("[data-report]");
  if(report){await reportPost(report.dataset.report);return;}
  const demo=event.target.closest("[data-demo-message]");
  if(demo){showToast("Conversas privadas estarão disponíveis após conectar o banco do NEXO.");$("#account").scrollIntoView({behavior:"smooth"});return;}
  const message=event.target.closest("[data-message-post]");
  if(message){
    if(!currentUser){showToast("Entre na sua conta para conversar.");$("#account").scrollIntoView({behavior:"smooth"});return;}
    if(message.dataset.author===currentUser.id){showToast("Esta é sua própria publicação.");return;}
    const post=posts.find(p=>p.id===message.dataset.messagePost);
    if(!post?.author_id){showToast("Não foi possível identificar o autor.");return;}
    selectedConversation={otherId:post.author_id,postId:post.id,name:"Autor da publicação"};
    $("#mensagens").hidden=false;
    $("#mensagens").scrollIntoView({behavior:"smooth"});
    await openConversation(post.author_id,post.id,"Autor da publicação");
  }
});
form.addEventListener("submit",async event=>{
  event.preventDefault();
  const title=$("#post-title").value.trim(),description=$("#post-description").value.trim();
  const city=$("#post-city").value.trim(),country=$("#post-country").value.trim(),type=$("#post-type").value;
  if(title.length<5||description.length<10){showToast("O título precisa ter 5 caracteres e a descrição 10.");return;}
  if(connectedMode){
    if(!currentUser){showToast("Entre na sua conta para publicar no mural compartilhado.");return;}
    const {error}=await supabaseClient.from("posts").insert({author_id:currentUser.id,category:type,title,body:description,city:city||null,country:country||null});
    if(error){showToast("Não foi possível publicar. Confira os campos e tente novamente.");return;}
    await loadSharedPosts();form.reset();closeDialog();showToast("Publicação compartilhada com a comunidade!");return;
  }
  if(posts.length>=MAX_POSTS){showToast("Limite de 100 publicações locais atingido.");return;}
  const post={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),type,title,description,city,country,createdAt:Date.now(),author_id:null};
  if(!validPost(post)){showToast("Revise os campos e tente novamente.");return;}
  posts.unshift(post);savePosts();render();form.reset();closeDialog();showToast("Publicação salva somente neste dispositivo.");
});
authForm.addEventListener("submit",async event=>{
  event.preventDefault();
  if(!connectedMode||!supabaseClient){showToast("O administrador ainda precisa configurar o Supabase.");return;}
  const email=$("#auth-email").value.trim(),password=$("#auth-password").value;
  const {error}=await supabaseClient.auth.signInWithPassword({email,password});
  showToast(error?"Não foi possível entrar. Confira e-mail e senha.":"Login realizado.");
});
$("#signup-button").addEventListener("click",async()=>{
  if(!connectedMode||!supabaseClient){showToast("O administrador ainda precisa configurar o Supabase.");return;}
  const email=$("#auth-email").value.trim(),password=$("#auth-password").value,name=$("#auth-name").value.trim();
  if(!email||password.length<8||name.length<2){showToast("Informe nome, e-mail válido e senha com pelo menos 8 caracteres.");return;}
  const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:name}}});
  if(error){showToast("Não foi possível criar a conta. Confira os dados.");return;}
  showToast(data.session?"Conta criada e conectada.":"Conta criada. Confira seu e-mail para confirmar o cadastro.");
});
$("#logout-button").addEventListener("click",async()=>{
  if(!supabaseClient)return;
  const {error}=await supabaseClient.auth.signOut();
  if(!error){selectedConversation=null;$("#conversation").innerHTML='<div class="conversation-empty">Entre para ver suas conversas.</div>';}
  showToast(error?"Não foi possível sair.":"Você saiu da sua conta.");
});
$("#refresh-inbox").addEventListener("click",loadInbox);
$("#refresh-reports").addEventListener("click",loadModeration);
$("#inbox-list").addEventListener("click",async event=>{
  const button=event.target.closest("[data-conversation]");
  if(!button)return;
  const item=conversations[Number(button.dataset.conversation)];
  if(item)await openConversation(item.otherId,item.postId,item.name);
});
$("#moderation-list").addEventListener("click",async event=>{
  const statusButton=event.target.closest("[data-report-status]");
  if(statusButton){
    const {error}=await supabaseClient.from("reports").update({status:statusButton.dataset.status}).eq("id",statusButton.dataset.reportStatus);
    showToast(error?"Não foi possível atualizar a denúncia.":"Denúncia atualizada.");await loadModeration();return;
  }
  const hideButton=event.target.closest("[data-hide-post]");
  if(hideButton){
    if(!confirm("Ocultar esta publicação do mural?"))return;
    const {error}=await supabaseClient.from("posts").update({status:"hidden"}).eq("id",hideButton.dataset.hidePost);
    showToast(error?"Não foi possível ocultar a publicação.":"Publicação ocultada.");await loadSharedPosts();await loadModeration();
  }
});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
setAccountUI();
initializeBackend();
