const STORAGE_KEY = "nexo.posts.v1";
const REPORTS_KEY = "nexo.reports.v1";
const MAX_POSTS = 100;
const demoPosts = [
  {id:"demo-1",type:"Ajuda",title:"Doação de roupas infantis",description:"Tenho roupas infantis em bom estado para doar. Quero encontrar uma família que esteja precisando.",city:"Guariba - SP",contact:"Entre em contato pelo mural",createdAt:Date.now()-3600000},
  {id:"demo-2",type:"Oportunidade",title:"Procuro trabalho como ajudante",description:"Tenho disponibilidade durante a semana e experiência com organização, limpeza e serviços gerais.",city:"Ribeirão Preto - SP",contact:"Contato a combinar",createdAt:Date.now()-7200000},
  {id:"demo-3",type:"Aprendizado",title:"Posso ensinar informática básica",description:"Quero compartilhar noções de celular, e-mail e internet com quem deseja aprender sem pressa.",city:"Online",contact:"Mensagem pelo mural",createdAt:Date.now()-86400000}
];
let activeFilter = "Todos";
let posts = loadPosts();
let supabaseClient = null;
let currentUser = null;
let connectedMode = false;
const grid = document.querySelector("#post-grid");
const dialog = document.querySelector("#post-dialog");
const form = document.querySelector("#post-form");
const toast = document.querySelector("#toast");
const connectionStatus = document.querySelector("#connection-status");
const authForm = document.querySelector("#auth-form");
document.querySelector("#year").textContent = new Date().getFullYear();

function validPost(post){
  return post && typeof post === "object" &&
    typeof post.id === "string" && typeof post.title === "string" &&
    typeof post.description === "string" &&
    ["Ajuda","Oportunidade","Aprendizado","Serviço"].includes(post.type) &&
    typeof post.city === "string" && typeof post.contact === "string" &&
    Number.isFinite(post.createdAt) &&
    post.title.length <= 75 && post.description.length <= 500 &&
    post.city.length <= 50 && post.contact.length <= 80;
}
function loadPosts(){
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if(!saved) return demoPosts;
    const parsed = JSON.parse(saved);
    if(!Array.isArray(parsed)) return demoPosts;
    return parsed.filter(validPost).slice(0,MAX_POSTS);
  } catch { return demoPosts; }
}
function savePosts(){
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(posts.slice(0,MAX_POSTS))); }
  catch { showToast("Não foi possível salvar neste navegador."); }
}
function saveLocalReport(report){
  try {
    const previous = JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
    const reports = Array.isArray(previous) ? previous.slice(-99) : [];
    reports.push(report);
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
    return true;
  } catch { return false; }
}
function escapeHTML(value){ return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function dateLabel(timestamp){
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "Data indisponível" : date.toLocaleDateString("pt-BR",{day:"2-digit",month:"short"});
}
function typeClass(type){ return ({Oportunidade:"opportunity",Aprendizado:"learning",Serviço:"service"})[type] || ""; }
function render(){
  const query = document.querySelector("#search").value.trim().toLocaleLowerCase("pt-BR");
  const visible = posts.filter(post => (activeFilter === "Todos" || post.type === activeFilter) && [post.title,post.description,post.city,post.type].join(" ").toLocaleLowerCase("pt-BR").includes(query));
  grid.innerHTML = visible.map(post => `<article class="post-card"><div class="post-top"><span class="tag ${typeClass(post.type)}">${escapeHTML(post.type.toUpperCase())}</span><time class="post-date">${dateLabel(post.createdAt)}</time></div><h3>${escapeHTML(post.title)}</h3><p>${escapeHTML(post.description)}</p><div class="post-bottom"><span>⌖ ${escapeHTML(post.city || "Local não informado")}</span>${connectedMode ? `<button class="post-contact" type="button" disabled aria-disabled="true">Contato indisponível</button>` : `<button class="post-contact" data-contact="${escapeHTML(post.contact || "")}">Ver contato ↗</button>`}</div><div class="post-report-row"><button class="post-report" type="button" data-report="${escapeHTML(post.id)}" aria-label="Denunciar publicação: ${escapeHTML(post.title)}">Denunciar</button></div></article>`).join("");
  document.querySelector("#post-count").textContent = `${visible.length} ${visible.length === 1 ? "publicação encontrada" : "publicações encontradas"}`;
  document.querySelector("#empty-state").hidden = visible.length !== 0;
  grid.hidden = visible.length === 0;
}
function showToast(message){
  toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer = setTimeout(()=>toast.classList.remove("show"),3200);
}
function openDialog(){ dialog.showModal(); }
function closeDialog(){ dialog.close(); }
function setAccountUI(){
  const localLabel=document.querySelector("#board-mode-label");
  if(localLabel) localLabel.textContent=connectedMode ? "Mural compartilhado" : "Demonstração local";
  const contactLabel=document.querySelector("#post-contact-label");
  if(contactLabel) contactLabel.hidden=connectedMode;
  document.querySelector("#logout-button").hidden = !currentUser;
  document.querySelector("#auth-submit").hidden = !!currentUser;
  document.querySelector("#signup-button").hidden = !!currentUser;
  document.querySelector("#auth-email").disabled = !!currentUser;
  document.querySelector("#auth-password").disabled = !!currentUser;
  document.querySelector("#auth-user").textContent = currentUser ? `Conectado: ${currentUser.email}` : "Você ainda não entrou.";
}
async function loadSharedPosts(){
  const {data,error}=await supabaseClient.from("posts").select("id,category,title,body,city,created_at").eq("status","published").order("created_at",{ascending:false}).limit(100);
  if(error){showToast("Não foi possível carregar o mural compartilhado.");return;}
  posts=(data||[]).map(p=>({id:p.id,type:p.category,title:p.title,description:p.body,city:p.city||"Local não informado",contact:"Contato privado ainda não está disponível",createdAt:new Date(p.created_at).getTime()}));
  render();
}
async function initializeBackend(){
  const cfg=window.NEXO_SUPABASE_CONFIG;
  if(!cfg || !cfg.url || !cfg.anonKey || !window.supabase?.createClient){
    connectionStatus.textContent="Modo demonstração local — configure Supabase para compartilhar publicações.";
    setAccountUI();render();return;
  }
  try{
    supabaseClient=window.supabase.createClient(cfg.url,cfg.anonKey);
    connectedMode=true;
    setAccountUI();render();
    connectionStatus.textContent="Conectando ao banco seguro do NEXO…";
    const {data:{session},error}=await supabaseClient.auth.getSession();
    if(error) throw error;
    currentUser=session?.user||null;
    setAccountUI();
    connectionStatus.textContent="Banco conectado. Publicações e denúncias usam o servidor compartilhado.";
    await loadSharedPosts();
    supabaseClient.auth.onAuthStateChange((_event,session)=>{
      currentUser=session?.user||null;setAccountUI();
      setTimeout(()=>loadSharedPosts(),0);
    });
  }catch(error){
    connectedMode=false;
    setAccountUI();render();
    connectionStatus.textContent="Não foi possível conectar. Confira URL, chave e configuração do Supabase.";
    console.error("NEXO backend:",error);
    setAccountUI();
  }
}
["#open-post-top","#open-post-hero","#open-post-board","#empty-create"].forEach(id=>document.querySelector(id).addEventListener("click",openDialog));
document.querySelector("#close-dialog").addEventListener("click",closeDialog);
document.querySelector("#cancel-dialog").addEventListener("click",closeDialog);
dialog.addEventListener("click",event=>{if(event.target===dialog) closeDialog();});
document.querySelectorAll(".filter").forEach(button=>button.addEventListener("click",()=>{
  activeFilter=button.dataset.filter;
  document.querySelectorAll(".filter").forEach(item=>item.classList.toggle("active",item===button));
  render();
}));
document.querySelector("#search").addEventListener("input",render);
grid.addEventListener("click",async event=>{
  const reportButton=event.target.closest("[data-report]");
  if(reportButton){
    const postId=reportButton.dataset.report;
    const reason=prompt("Conte brevemente por que deseja sinalizar esta publicação (mínimo 5 caracteres):");
    if(reason===null)return;
    const cleanReason=reason.trim();
    if(cleanReason.length<5||cleanReason.length>500){showToast("A justificativa deve ter entre 5 e 500 caracteres.");return;}
    if(connectedMode){
      if(!currentUser){showToast("Entre na sua conta para enviar uma denúncia.");return;}
      const {error}=await supabaseClient.from("reports").insert({reporter_id:currentUser.id,post_id:postId,reason:cleanReason});
      showToast(error?"Não foi possível enviar. Tente novamente.":"Denúncia enviada para análise da equipe.");
    }else{
      const ok=saveLocalReport({postId,reason:cleanReason,createdAt:Date.now()});
      showToast(ok?"Sinalização salva somente neste dispositivo. Não foi enviada à equipe.":"Não foi possível salvar a sinalização.");
    }
    return;
  }
  const button=event.target.closest("[data-contact]");
  if(!button)return;
  const contact=button.dataset.contact;
  if(connectedMode){showToast("O contato privado ainda não está disponível nesta versão.");return;}
  if(!contact||contact==="Entre em contato pelo mural"||contact==="Mensagem pelo mural"||contact==="Contato a combinar"){
    showToast("Este mural é uma demonstração. O contato direto será ativado na próxima etapa.");return;
  }
  if(confirm("O contato foi informado publicamente por quem publicou. Deseja copiá-lo?")){
    if(!navigator.clipboard?.writeText){showToast("A cópia não está disponível neste navegador.");return;}
    navigator.clipboard.writeText(contact).then(()=>showToast("Contato copiado.")).catch(()=>showToast("Não foi possível copiar o contato."));
  }
});
form.addEventListener("submit",async event=>{
  event.preventDefault();
  const title=document.querySelector("#post-title").value.trim();
  const description=document.querySelector("#post-description").value.trim();
  const city=document.querySelector("#post-city").value.trim()||"Local não informado";
  const type=document.querySelector("#post-type").value;
  const contact=document.querySelector("#post-contact").value.trim();
  if(!title||!description){showToast("Preencha o título e a descrição.");return;}
  if(connectedMode){
    if(!currentUser){showToast("Entre na sua conta para publicar no mural compartilhado.");return;}
    const {error}=await supabaseClient.from("posts").insert({author_id:currentUser.id,category:type,title,body:description,city});
    if(error){showToast("Não foi possível publicar. Confira os campos e tente novamente.");return;}
    await loadSharedPosts();form.reset();closeDialog();showToast("Publicação compartilhada com a comunidade!");
    return;
  }
  if(posts.length>=MAX_POSTS){showToast("Limite de 100 publicações locais atingido.");return;}
  const post={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),type,title,description,city,contact,createdAt:Date.now()};
  if(!validPost(post)){showToast("Revise os campos e tente novamente.");return;}
  posts.unshift(post);savePosts();render();form.reset();closeDialog();showToast("Publicação adicionada neste dispositivo!");
});
authForm.addEventListener("submit",async event=>{
  event.preventDefault();
  if(!connectedMode||!supabaseClient){showToast("Configure o Supabase antes de entrar.");return;}
  const email=document.querySelector("#auth-email").value.trim();
  const password=document.querySelector("#auth-password").value;
  const {error}=await supabaseClient.auth.signInWithPassword({email,password});
  showToast(error?"Não foi possível entrar. Confira e-mail e senha.":"Login realizado.");
});
document.querySelector("#signup-button").addEventListener("click",async()=>{
  if(!connectedMode||!supabaseClient){showToast("Configure o Supabase antes de criar uma conta.");return;}
  const email=document.querySelector("#auth-email").value.trim();
  const password=document.querySelector("#auth-password").value;
  if(!email||password.length<8){showToast("Informe um e-mail válido e senha com pelo menos 8 caracteres.");return;}
  const {data,error}=await supabaseClient.auth.signUp({email,password});
  if(error){showToast("Não foi possível criar a conta. Confira os dados.");return;}
  showToast(data.session?"Conta criada e conectada.":"Conta criada. Confira seu e-mail para confirmar o cadastro.");
});
document.querySelector("#logout-button").addEventListener("click",async()=>{
  if(!supabaseClient)return;
  const {error}=await supabaseClient.auth.signOut();
  showToast(error?"Não foi possível sair.":"Você saiu da sua conta.");
});
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
setAccountUI();render();initializeBackend();
