"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend 
} from 'recharts';
import { 
  Plus, Home, List, PieChart as PieIcon, Settings, 
  Eye, EyeOff, Utensils, Car, House, PartyPopper, 
  Stethoscope, GraduationCap, Banknote, Package,
  CreditCard, Smartphone, DollarSign, ArrowUpRight, 
  ArrowDownLeft, Percent, Moon, Sun, Bell, Download, Trash2, Info, LogOut, MessageSquare, X, Camera, User, Loader2, RefreshCw, Calendar
} from "lucide-react";

const CORES = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6'];

export default function GuruCashApp() {
  // --- UI & NAVIGATION ---
  const [abaAtiva, setAbaAtiva] = useState('home'); 
  const [modalAberto, setModalAberto] = useState(false);
  const [detalheAberto, setDetalheAberto] = useState<any>(null);
  const [darkMode, setDarkMode] = useState(true);
  const [privacidade, setPrivacidade] = useState(false);
  const [notificacoes, setNotificacoes] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [modalPerfilAberto, setModalPerfilAberto] = useState(false);

  // --- LÓGICA DO GOOGLE (Correta) ---
  const handleLoginGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin 
      }
    });
    if (error) alert("Erro ao logar com Google: " + error.message);
  };


  // --- DATA STATES ---
  const [user, setUser] = useState<any>(null);
  const [perfil, setPerfil] = useState({ username: "", avatar_url: "" });
  const [editUsername, setEditUsername] = useState("");
  const [errorPerfil, setErrorPerfil] = useState("");
  const [categorias, setCategorias] = useState<any[]>([]);
  const [transacoes, setTransacoes] = useState<any[]>([]);
  const [metaMensal, setMetaMensal] = useState(2000);
  const [inputMeta, setInputMeta] = useState("");

  // --- FORM STATES ---
  const [tipo, setTipo] = useState<'despesa' | 'receita'>('despesa');
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("PIX");
  const [recorrente, setRecorrente] = useState(false);
  const [dataLancamento, setDataLancamento] = useState(new Date().toISOString().split('T')[0]);

  // --- AUTH STATES ---
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoginModo, setIsLoginModo] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);

  // --- CHAT IA STATES ---
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [perguntaIA, setPerguntaIA] = useState("");
  const [mensagens, setMensagens] = useState<{ role: 'user' | 'ia', content: string }[]>([]);
  const [loadingIA, setLoadingIA] = useState(false);
  const [insightIA, setInsightIA] = useState("Analisando suas finanças..."); // NOVO ESTADO PARA DICA
  const scrollRef = useRef<HTMLDivElement>(null);

  // --- AUTO SCROLL LOGIC ---
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [mensagens, loadingIA]);

  const limparChat = () => setMensagens([]);

  const getIcon = (nome: string) => {
    switch (nome) {
      case "Alimentação": return <Utensils size={18} />;
      case "Transporte": return <Car size={18} />;
      case "Moradia": return <House size={18} />;
      case "Lazer": return <PartyPopper size={18} />;
      case "Saúde": return <Stethoscope size={18} />;
      case "Educação": return <GraduationCap size={18} />;
      case "Salário": return <Banknote size={18} />;
      default: return <Package size={18} />;
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchPerfil(session.user.id);
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchPerfil(session.user.id);
    });
    
    const metaSalva = localStorage.getItem("guru_meta");
    if (metaSalva) { setMetaMensal(Number(metaSalva)); setInputMeta(metaSalva); }

    const fetchCategorias = async () => {
      const { data } = await supabase.from("categorias").select("*");
      if (data) setCategorias(data);
    };
    fetchCategorias();
  }, []);

  const fetchPerfil = async (userId: string) => {
    const { data, error } = await supabase.from("perfis").select("*").eq("id", userId).single();
    if (data) {
        setPerfil(data);
        if (data.meta_mensal) {
          setMetaMensal(Number(data.meta_mensal));
          setInputMeta(data.meta_mensal.toString());
        }
    }
    else if (error && error.code === "PGRST116") setModalPerfilAberto(true);
  };

  const fetchTransacoes = async () => {
    if (!user) return;
    const { data } = await supabase.from("transacoes").select("*, categorias(nome, tipo)").eq("user_id", user.id).order("data", { ascending: false });
    if (data) setTransacoes(data);
  };

  useEffect(() => { fetchTransacoes(); }, [user]);

  // --- FUNÇÃO DE LOGIN E CADASTRO ---
  const handleAuth = async (e: any) => {
    e.preventDefault();
    setAuthLoading(true);
    if (isLoginModo) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) alert("Erro ao entrar: " + error.message);
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) alert("Erro ao cadastrar: " + error.message);
      else {
        alert("Conta criada! Já pode entrar.");
        setIsLoginModo(true);
      }
    }
    setAuthLoading(false);
  };

  // --- FUNÇÃO PARA EXPORTAR CSV ---
  const exportarCSV = () => {
    if (transacoes.length === 0) return alert("Não há dados para exportar.");
    const cabecalho = "Data,Descrição,Categoria,Tipo,Valor,Forma de Pagamento,Recorrente\n";
    const linhas = transacoes.map(t => {
      const dataFormatada = new Date(t.data).toLocaleDateString('pt-BR');
      const desc = t.descricao || "Sem descrição";
      const cat = t.categorias?.nome || "";
      const tipo = t.categorias?.tipo || "";
      const val = t.valor;
      const forma = t.forma_pagamento || "PIX";
      const rec = t.recorrente ? "Sim" : "Não";
      return `${dataFormatada},"${desc}","${cat}",${tipo},${val},${forma},${rec}`;
    }).join("\n");
    
    const blob = new Blob(["\uFEFF" + cabecalho + linhas], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `GuruCash_Extrato.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- FUNÇÃO PARA EXCLUIR ---
  const handleExcluirGasto = async (id: string) => {
    if (!window.confirm("Deseja realmente excluir este registro?")) return;
    const { error } = await supabase.from("transacoes").delete().eq("id", id);
    if (!error) {
      setDetalheAberto(null);
      fetchTransacoes();
    }
  };

  // --- UPLOAD FOTO ---
  const uploadAvatar = async (event: any) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) return;
      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);
      await supabase.from('perfis').update({ avatar_url: publicUrl }).eq('id', user.id);
      setPerfil({ ...perfil, avatar_url: publicUrl });
    } catch (e: any) { alert("Erro no upload: " + e.message); } 
    finally { setUploading(false); }
  };

  const handleSalvarPerfil = async () => {
    setErrorPerfil("");
    if (!editUsername || editUsername.length < 3) return setErrorPerfil("Mínimo de 3 letras.");
    const { error } = await supabase.from("perfis").upsert({ id: user.id, username: editUsername, avatar_url: perfil.avatar_url });
    if (error) setErrorPerfil(error.message.includes("unique") ? "Nome já existe." : "Erro ao salvar.");
    else { setPerfil({ ...perfil, username: editUsername }); setModalPerfilAberto(false); }
  };

  // --- LÓGICA DE DATAS REAIS ---
  const agora = new Date();
  const nomeMesAtual = agora.toLocaleString('pt-BR', { month: 'long' });
  const anoAtual = agora.getFullYear();

  const transacoesMes = transacoes.filter(t => {
    const d = new Date(t.data);
    return d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear();
  });

  const receitasMes = Number(transacoesMes.filter(t => t.categorias?.tipo === 'receita').reduce((a, b) => a + b.valor, 0).toFixed(2));
  const despesasMes = Number(transacoesMes.filter(t => t.categorias?.tipo === 'despesa').reduce((a, b) => a + b.valor, 0).toFixed(2));
  const saldoMes = receitasMes - despesasMes;
  const porcentagemMeta = metaMensal > 0 ? Math.min((despesasMes / metaMensal) * 100, 100) : 0;
  const economia = receitasMes > 0 ? Math.round(((receitasMes - despesasMes) / receitasMes) * 100) : 0;

  // --- NOVO SISTEMA DE DICAS COM IA ---
  const obterInsightIA = async () => {
    if (transacoesMes.length === 0) {
      setInsightIA("Lance seus primeiros gastos para eu analisar seu perfil.");
      return;
    }
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          pergunta: "Baseado nos meus gastos deste mês, me dê uma dica financeira muito curta e direta (máximo 15 palavras) sobre meu comportamento atual.", 
          transacoes: transacoesMes, 
          saldoAtual: saldoMes 
        }),
      });
      const data = await res.json();
      setInsightIA(data.resposta);
    } catch (e) {
      setInsightIA("Mantenha o foco nos seus objetivos financeiros!");
    }
  };

  // Trigger para atualizar a dica sempre que as transações mudarem
  useEffect(() => {
    if (user && transacoes.length > 0) {
      obterInsightIA();
    }
  }, [transacoesMes.length, saldoMes]);

  // --- EVOLUÇÃO REAL ÚLTIMOS 5 MESES ---
  const mesesAbreviados = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const dadosEvolucao = Array.from({ length: 5 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (4 - i));
    const m = d.getMonth();
    const y = d.getFullYear();
    const tDaqueleMes = transacoes.filter(t => {
      const dt = new Date(t.data);
      return dt.getMonth() === m && dt.getFullYear() === y;
    });

    // Calculando e forçando 2 casas decimais logo na geração do array
    const recRaw = tDaqueleMes.filter(t => t.categorias?.tipo === 'receita').reduce((a, b) => a + b.valor, 0);
    const desRaw = tDaqueleMes.filter(t => t.categorias?.tipo === 'despesa').reduce((a, b) => a + b.valor, 0);

    return {
      name: mesesAbreviados[m],
      receitas: Number(recRaw.toFixed(2)),
      despesas: Number(desRaw.toFixed(2)),
    };
  });

  const dadosPie = transacoesMes.filter(t => t.categorias?.tipo === 'despesa').reduce((acc: any[], curr) => {
    const nome = curr.categorias?.nome || "Outros";
    const i = acc.findIndex(item => item.name === nome);
    if (i >= 0) acc[i].value += curr.valor; else acc.push({ name: nome, value: curr.valor });
    return acc;
  }, []);

  const handleUpdateMeta = async () => {
    const novaMeta = Number(inputMeta);
    if (isNaN(novaMeta)) return alert("Digite um valor válido.");
    const { error } = await supabase.from("perfis").update({ meta_mensal: novaMeta }).eq("id", user.id);
    if (!error) {
      setMetaMensal(novaMeta);
      localStorage.setItem("guru_meta", novaMeta.toString());
      alert("Meta financeira atualizada!");
    } else {
      alert("Erro ao salvar meta: " + error.message);
    }
  };

  const handleSalvar = async () => {
    if (!valor || !categoriaId) return alert("Preencha os campos obrigatórios.");
    const { error } = await supabase.from("transacoes").insert([
      { 
        user_id: user.id, 
        descricao, 
        valor: parseFloat(valor), 
        categoria_id: categoriaId, 
        forma_pagamento: formaPagamento, 
        data: new Date(dataLancamento).toISOString(), 
        recorrente: recorrente 
      }
    ]);
    if (!error) { 
        setModalAberto(false); 
        setRecorrente(false); 
        setDataLancamento(new Date().toISOString().split('T')[0]); 
        fetchTransacoes(); 
    }
  };

  const perguntarParaIA = async () => {
  if (!perguntaIA.trim()) return;

  // Criamos a constante msgUser para facilitar o uso no restante da função
  const msgUser = perguntaIA; 

  setMensagens(prev => [...prev, { role: 'user', content: msgUser }]);
  setPerguntaIA("");
  setLoadingIA(true);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        pergunta: msgUser, // Agora msgUser existe aqui em cima
        transacoes: transacoesMes, 
        saldoAtual: saldoMes 
      }),
    });
    const data = await res.json();
    setMensagens(prev => [...prev, { role: 'ia', content: data.resposta }]);
  } catch (e) { 
    console.error(e); 
  } finally {
    setLoadingIA(false);
  }
};

  // --- TELA DE LOGIN ---
  if (!user) {
    return (
      <div className={`h-screen flex flex-col items-center justify-center p-6 transition-colors duration-500 ${darkMode ? 'bg-zinc-950 text-white' : 'bg-zinc-50 text-zinc-900'}`}>
        <h1 className="text-4xl font-black italic tracking-tighter mb-8 text-indigo-600">GURUCASH</h1>
        <form onSubmit={handleAuth} className={`w-full max-w-sm p-8 rounded-[40px] text-center space-y-4 shadow-2xl transition-colors duration-500 border ${darkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
          <h2 className="font-bold text-lg">{isLoginModo ? "Acesse sua conta" : "Crie sua conta"}</h2>
          <input 
            type="email" 
            required
            placeholder="Seu e-mail" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full p-4 rounded-2xl outline-none focus:border-indigo-600 transition-colors font-bold border ${darkMode ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-200 text-zinc-900'}`}
          />
          <input 
            type="password" 
            required
            placeholder="Sua senha" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full p-4 rounded-2xl outline-none focus:border-indigo-600 transition-colors font-bold border ${darkMode ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-200 text-zinc-900'}`}
          />
          <button 
            type="submit"
            disabled={authLoading}
            className="w-full p-4 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-50 flex justify-center items-center h-[56px]"
          >
            {authLoading ? <Loader2 className="animate-spin" size={24} /> : (isLoginModo ? "ENTRAR" : "CADASTRAR")}
          </button>

          {/* O BOTÃO ENTRA AQUI, FORA DA FUNÇÃO ACIMA */}
          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-zinc-800"></div>
            <span className="flex-shrink mx-4 text-zinc-500 text-xs font-bold uppercase">ou</span>
            <div className="flex-grow border-t border-zinc-800"></div>
          </div>

          <button 
            type="button"
            onClick={handleLoginGoogle}
            className={`w-full p-4 flex items-center justify-center gap-3 font-bold rounded-2xl border transition-all active:scale-95 ${darkMode ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'}`}
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            Entrar com Google
          </button>

          <p 
            onClick={() => setIsLoginModo(!isLoginModo)} 
            className={`text-xs font-bold cursor-pointer hover:underline transition-colors ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}
          >
            {isLoginModo ? "Não tem conta? Crie uma aqui" : "Já tem conta? Faça login"}
          </p>
        </form>
      </div>
    );
  }

  return (
    <main className={`min-h-screen ${darkMode ? 'bg-zinc-950 text-white' : 'bg-zinc-50 text-zinc-900'} transition-colors duration-500 pb-28`}>
      
      {abaAtiva === 'home' && (
        <div className="p-6 max-w-md mx-auto space-y-6">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-3">
               <div className={`w-10 h-10 rounded-full border-2 border-indigo-600 p-0.5 overflow-hidden flex items-center justify-center ${darkMode ? 'bg-zinc-900' : 'bg-zinc-200'}`}>
                  {perfil.avatar_url ? <img src={perfil.avatar_url} className="w-full h-full object-cover rounded-full" /> : <User size={20} className={darkMode ? 'text-zinc-700' : 'text-zinc-500'}/>}
               </div>
               <div>
                  <p className="text-[10px] font-black opacity-40 uppercase">Olá, @{perfil.username || 'usuário'}</p>
                  <h1 className="text-xl font-black tracking-tighter italic">GURUCASH</h1>
               </div>
            </div>
            <div className="flex gap-4">
               <button onClick={() => setPrivacidade(!privacidade)}>{privacidade ? <EyeOff size={20}/> : <Eye size={20}/>}</button>
               <Plus className="bg-indigo-600 text-white rounded-lg p-1 cursor-pointer" onClick={() => setModalAberto(true)} />
            </div>
          </div>

          <div className="bg-emerald-500 p-8 rounded-[32px] text-zinc-950 shadow-2xl relative">
             <p className="text-[10px] font-black uppercase opacity-60 tracking-widest">Saldo Mensal</p>
             <h2 className={`text-4xl font-black mt-1 ${privacidade ? 'blur-lg' : ''}`}>
               R$ {saldoMes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
             </h2>
             <div className="mt-6 flex justify-between items-center opacity-60 font-bold text-[10px] uppercase">
                <span>{nomeMesAtual} {anoAtual}</span>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className={`border p-5 rounded-3xl shadow-sm ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200'}`}>
                <ArrowUpRight className="text-emerald-400 mb-2" size={18} />
                <p className="text-[9px] font-black uppercase text-zinc-500">Ganhos</p>
                <p className="text-sm font-bold text-emerald-400">R$ {receitasMes.toFixed(2)}</p>
             </div>
             <div className={`border p-5 rounded-3xl shadow-sm ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200'}`}>
                <ArrowDownLeft className="text-rose-400 mb-2" size={18} />
                <p className="text-[9px] font-black uppercase text-zinc-500">Gastos</p>
                <p className="text-sm font-bold text-rose-400">R$ {despesasMes.toFixed(2)}</p>
             </div>
          </div>

          <div className={`border p-6 rounded-[32px] space-y-4 shadow-sm ${darkMode ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-200'}`}>
             <div className="flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Avanço da Meta</h3>
                <span className="text-indigo-400 font-bold text-xs">{porcentagemMeta.toFixed(0)}%</span>
             </div>
             <div className="w-full h-2 bg-zinc-800/20 rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-700 ${porcentagemMeta > 90 ? 'bg-rose-500' : 'bg-indigo-500'}`} style={{ width: `${porcentagemMeta}%` }} />
             </div>
             <div className="flex gap-2 pt-2">
                <input type="number" value={inputMeta} onChange={(e) => setInputMeta(e.target.value)} className={`flex-1 rounded-xl p-3 text-xs outline-none border ${darkMode ? 'bg-zinc-950/50 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`} placeholder="Definir Meta" />
                <button onClick={handleUpdateMeta} className="bg-indigo-600 px-4 rounded-xl font-bold text-[10px] uppercase text-white shadow-lg">Salvar</button>
             </div>
          </div>

          {/* DICA DO GURU ATUALIZADA PARA USAR O ESTADO DA IA */}
          <div className="bg-indigo-600/10 border border-indigo-500/20 p-6 rounded-[32px] flex gap-4 items-start animate-in slide-in-from-left-4 duration-700">
            <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg">
              <Info size={20} />
            </div>
            <div>
              <p className="text-indigo-400 text-[10px] font-black uppercase tracking-widest mb-1">Dica do Guru IA</p>
              <p className="text-xs font-bold leading-relaxed opacity-90">{insightIA}</p>
            </div>
          </div>
        </div>
      )}

      {abaAtiva === 'analise' && (
        <div className="p-6 max-w-md mx-auto space-y-6 animate-in fade-in">
          <h2 className="text-2xl font-black italic tracking-tighter">ANÁLISES</h2>
          
          <div className="grid grid-cols-3 gap-3">
             <div className={`p-4 rounded-2xl border text-center ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                <ArrowUpRight className="mx-auto text-emerald-400 mb-1" size={14}/>
                <p className="text-[8px] font-black text-zinc-500 uppercase">Receitas</p>
                <p className="text-[10px] font-bold text-emerald-400">R$ {receitasMes.toFixed(0)}</p>
             </div>
             <div className={`p-4 rounded-2xl border text-center ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                <ArrowDownLeft className="mx-auto text-rose-400 mb-1" size={14}/>
                <p className="text-[8px] font-black text-zinc-500 uppercase">Despesas</p>
                <p className="text-[10px] font-bold text-rose-400">R$ {despesasMes.toFixed(2)}</p>
             </div>
             <div className={`p-4 rounded-2xl border text-center ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                <Percent className="mx-auto text-indigo-400 mb-1" size={14}/>
                <p className="text-[8px] font-black text-zinc-500 uppercase">Economia</p>
                <p className="text-[10px] font-bold text-indigo-400">{economia}%</p>
             </div>
          </div>

      {/* 1. Adicionado min-w-0 aqui na div pai */}
<div className={`p-6 rounded-[32px] border h-[300px] w-full min-w-0 ${darkMode ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
  <h3 className="text-[10px] font-black uppercase mb-6 tracking-widest text-zinc-500">Histórico de Meses</h3>
  
  {/* 2. Adicionado minWidth e minHeight no ResponsiveContainer */}
  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
    <BarChart data={dadosEvolucao}>
      <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} tick={{fill: '#71717a'}} />
      <Bar dataKey="receitas" fill="#10b981" radius={[4, 4, 0, 0]} barSize={10} />
      <Bar dataKey="despesas" fill="#fb7185" radius={[4, 4, 0, 0]} barSize={10} />
      {/* Aqui aproveitei para colocar o formatter que deixa o valor bonito com 2 casas decimais no balãozinho */}
      <Tooltip 
  cursor={{ fill: 'transparent' }} 
  contentStyle={{ 
    backgroundColor: darkMode ? '#18181b' : '#ffffff', 
    border: 'none', 
    borderRadius: '12px', 
    fontSize: '10px' 
  }} 
  // O segredo está no Number(value) para garantir que o toFixed funcione
  formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`}
/>
    </BarChart>
  </ResponsiveContainer>
</div>

          <div className={`p-6 rounded-[32px] border h-[300px] ${darkMode ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
             <h3 className="text-[10px] font-black uppercase mb-4 tracking-widest text-zinc-500">Categorias</h3>
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={dadosPie} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {dadosPie.map((_, i) => <Cell key={i} fill={CORES[i % CORES.length]} stroke="none" />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
             </ResponsiveContainer>
          </div>
        </div>
      )}

      {abaAtiva === 'transacoes' && (
          <div className="p-6 max-w-md mx-auto space-y-4 animate-in slide-in-from-right-4">
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-2xl font-black italic tracking-tighter">EXTRATO</h2>
               <button onClick={() => setModalAberto(true)} className="bg-indigo-600 text-white p-2 rounded-xl shadow-lg"><Plus size={20}/></button>
            </div>
            <div className="space-y-3">
               {transacoesMes.map(t => (
                 <div key={t.id} onClick={() => setDetalheAberto(t)} className={`p-4 rounded-2xl border flex justify-between items-center active:scale-95 transition-all cursor-pointer ${darkMode ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                    <div className="flex items-center gap-4">
                       <div className={`p-3 rounded-xl ${darkMode ? 'bg-zinc-800 text-zinc-400' : 'bg-zinc-100 text-zinc-600'}`}>{getIcon(t.categorias?.nome)}</div>
                       <div>
                         <p className="text-sm font-bold flex items-center gap-2">
                           {t.descricao}
                           {t.recorrente && <RefreshCw size={10} className="text-indigo-400" />}
                         </p>
                         <p className="text-[9px] font-black opacity-30 uppercase tracking-widest">{t.categorias?.nome}</p>
                       </div>
                    </div>
                    <span className={`font-black text-sm ${t.categorias?.tipo === 'receita' ? 'text-emerald-400' : (darkMode ? 'text-white' : 'text-zinc-900')}`}>
                       {t.categorias?.tipo === 'receita' ? '+' : '-'} R$ {t.valor.toFixed(2)}
                    </span>
                 </div>
               ))}
            </div>
          </div>
      )}

      {detalheAberto && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[110] flex items-center justify-center p-6 animate-in zoom-in-95">
           <div className={`w-full max-w-xs rounded-[40px] p-8 border shadow-2xl relative ${darkMode ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900'}`}>
              <button onClick={() => setDetalheAberto(null)} className="absolute top-6 left-6 text-zinc-500"><X size={18}/></button>
              
              <button 
                onClick={() => handleExcluirGasto(detalheAberto.id)} 
                className="absolute top-6 right-6 text-rose-500 hover:scale-110 transition-transform"
              >
                <Trash2 size={20}/>
              </button>
              
              <div className="text-center mt-8">
                 <div className="bg-zinc-800/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-400">
                    {getIcon(detalheAberto.categorias?.nome)}
                 </div>
                 <h2 className={`text-2xl font-black ${detalheAberto.categorias?.tipo === 'receita' ? 'text-emerald-400' : 'text-rose-400'}`}>
                   {detalheAberto.categorias?.tipo === 'receita' ? '+' : '-'} R$ {detalheAberto.valor.toFixed(2)}
                 </h2>
                 <p className="text-sm font-bold mt-2 uppercase opacity-50">{detalheAberto.descricao || 'Sem descrição'}</p>
              </div>

              <div className={`mt-8 space-y-4 border-t pt-6 text-[10px] font-black uppercase ${darkMode ? 'border-zinc-800' : 'border-zinc-200'}`}>
                 <div className="flex justify-between"><span>Categoria</span><span>{detalheAberto.categorias?.nome}</span></div>
                 <div className="flex justify-between"><span>Pagamento</span><span>{detalheAberto.forma_pagamento || "PIX"}</span></div>
                 <div className="flex justify-between"><span>Data</span><span>{new Date(detalheAberto.data).toLocaleDateString('pt-BR')}</span></div>
              </div>
           </div>
        </div>
      )}

      {abaAtiva === 'ajustes' && (
          <div className="p-6 max-w-md mx-auto space-y-6 animate-in slide-in-from-right-4">
             <h2 className="text-2xl font-black italic tracking-tighter">AJUSTES</h2>
             
             <div className={`rounded-[32px] border overflow-hidden ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                <div className={`p-6 border-b flex items-center gap-4 ${darkMode ? 'bg-zinc-900/80 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                   <div className="relative group">
                     <div className="bg-indigo-600 h-16 w-16 rounded-2xl flex items-center justify-center font-black text-white shadow-xl overflow-hidden">
                       {perfil.avatar_url ? <img src={perfil.avatar_url} className="w-full h-full object-cover" /> : <User size={30}/>}
                     </div>
                     <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-2xl opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                       {uploading ? <Loader2 size={20} className="animate-spin text-white"/> : <Camera size={20} className="text-white"/>}
                       <input type="file" className="hidden" accept="image/*" onChange={uploadAvatar} disabled={uploading}/>
                     </label>
                   </div>
                   <div className="flex-1 truncate">
                     <p className="text-sm font-bold truncate">@{perfil.username || 'usuario'}</p>
                     <p className="text-[10px] font-black opacity-30 uppercase italic">{user?.email}</p>
                   </div>
                   <button onClick={() => setModalPerfilAberto(true)} className={`p-2 rounded-xl ${darkMode ? 'bg-zinc-800 text-zinc-400' : 'bg-zinc-200 text-zinc-600'}`}><Settings size={18}/></button>
                </div>
                <div className="p-4 space-y-1">
                   <button onClick={() => setDarkMode(!darkMode)} className={`w-full flex items-center justify-between p-4 rounded-2xl transition-colors ${darkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                      <div className="flex items-center gap-3">{darkMode ? <Sun size={18}/> : <Moon size={18}/>} <span className="text-sm font-bold">Tema do App</span></div>
                      <div className={`w-10 h-5 rounded-full relative transition-colors ${darkMode ? 'bg-indigo-600' : 'bg-zinc-300'}`}>
                         <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${darkMode ? 'right-1' : 'left-1'}`} />
                      </div>
                   </button>
                   <button onClick={() => setNotificacoes(!notificacoes)} className={`w-full flex items-center justify-between p-4 rounded-2xl transition-colors ${darkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                      <div className="flex items-center gap-3"><Bell size={18}/> <span className="text-sm font-bold">Notificações</span></div>
                      <div className={`w-10 h-5 rounded-full relative transition-colors ${notificacoes ? 'bg-indigo-600' : 'bg-zinc-300'}`}>
                         <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${notificacoes ? 'right-1' : 'left-1'}`} />
                      </div>
                   </button>
                </div>
             </div>

             <div className={`rounded-[32px] border p-4 space-y-1 ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                 <button onClick={exportarCSV} className={`w-full flex items-center justify-between p-4 rounded-2xl transition-colors text-indigo-500 ${darkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                    <div className="flex items-center gap-3"><Download size={18}/> <span className="text-sm font-bold">Exportar para CSV</span></div>
                 </button>
                 <button className={`w-full flex items-center justify-between p-4 rounded-2xl transition-colors text-rose-500 ${darkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`} onClick={() => window.confirm("Excluir base de dados?")}>
                    <div className="flex items-center gap-3"><Trash2 size={18}/> <span className="text-sm font-bold">Excluir Base de Dados</span></div>
                 </button>
             </div>

             <div className={`rounded-[32px] border p-4 text-center ${darkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                 <div className="flex items-center justify-center gap-3 p-4 opacity-50"><Info size={18}/> <span className="text-xs font-bold">Versão 1.3.0 • GuruCash 2026</span></div>
                 <button onClick={() => supabase.auth.signOut()} className="w-full mt-2 text-rose-500 font-black text-xs uppercase underline">Sair da Conta</button>
             </div>
          </div>
      )}

      {modalPerfilAberto && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-xl z-[200] flex items-center justify-center p-6 animate-in fade-in">
          <div className={`w-full max-w-sm rounded-[40px] p-8 border shadow-2xl space-y-6 text-center ${darkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
            <h2 className={`text-xl font-black uppercase italic tracking-tighter ${darkMode ? 'text-white' : 'text-zinc-900'}`}>Seu Nome @</h2>
            <input type="text" value={editUsername} onChange={e => setEditUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} placeholder="@nome_usuario" className={`w-full p-4 border rounded-2xl outline-none focus:border-indigo-600 transition-colors font-bold ${darkMode ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-300 text-zinc-900'}`}/>
            {errorPerfil && <p className="text-rose-500 text-[10px] font-black text-center uppercase">{errorPerfil}</p>}
            <button onClick={handleSalvarPerfil} className="w-full p-4 bg-indigo-600 text-white font-black rounded-2xl active:scale-95 transition-all">SALVAR PERFIL</button>
          </div>
        </div>
      )}

      {modalAberto && (
        <div className="fixed inset-0 bg-zinc-950/90 backdrop-blur-xl z-[100] flex items-end animate-in fade-in">
           <div className={`w-full rounded-t-[40px] p-8 max-w-md mx-auto border-t ${darkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
              <div className="flex justify-between items-center mb-8">
                 <button onClick={() => setModalAberto(false)} className={`p-2 rounded-xl ${darkMode ? 'bg-zinc-800 text-white' : 'bg-zinc-100 text-zinc-900'}`}><X size={20}/></button>
                 <h2 className={`text-lg font-black uppercase tracking-widest italic ${darkMode ? 'text-white' : 'text-zinc-900'}`}>Lançar</h2>
                 <button onClick={handleSalvar} className="bg-emerald-500 text-zinc-950 px-4 py-2 rounded-xl font-bold">OK</button>
              </div>
              <div className={`flex p-1 rounded-2xl mb-6 shadow-inner ${darkMode ? 'bg-zinc-950' : 'bg-zinc-100'}`}>
                 <button onClick={() => setTipo('despesa')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${tipo === 'despesa' ? 'bg-rose-500 text-white' : 'text-zinc-600'}`}>Despesa</button>
                 <button onClick={() => setTipo('receita')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${tipo === 'receita' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-600'}`}>Receita</button>
              </div>
              <div className="space-y-4">
                 <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'}`}>
                    <p className="text-[10px] font-black text-zinc-500 uppercase mb-1 tracking-widest">Valor</p>
                    <input type="number" step="0.01" autoFocus className="bg-transparent text-4xl font-black outline-none w-full font-mono" placeholder="0,00" onChange={(e) => setValor(e.target.value)} />
                 </div>

                 <div className={`p-4 rounded-2xl border flex items-center gap-3 ${darkMode ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-zinc-200 shadow-sm'}`}>
                    <Calendar size={18} className="text-zinc-500" />
                    <input 
                      type="date" 
                      value={dataLancamento} 
                      onChange={(e) => setDataLancamento(e.target.value)} 
                      className={`bg-transparent text-sm font-bold outline-none w-full ${darkMode ? 'text-white' : 'text-zinc-900'}`} 
                    />
                 </div>

                 <select onChange={(e) => setCategoriaId(e.target.value)} className={`w-full p-4 rounded-2xl border text-sm font-bold outline-none ${darkMode ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'}`}>
                    <option value="">Selecione Categoria</option>
                    {categorias.filter(c => c.tipo === tipo).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                 </select>
                 <input placeholder="Descrição curta" onChange={(e) => setDescricao(e.target.value)} className={`w-full p-4 rounded-2xl border text-sm outline-none ${darkMode ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'}`} />
                 
                 <button 
                  onClick={() => setRecorrente(!recorrente)} 
                  className={`w-full p-4 rounded-2xl border transition-all flex items-center justify-center gap-3 text-xs font-black uppercase ${recorrente ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400' : (darkMode ? 'bg-zinc-950 border-zinc-800 text-zinc-600' : 'bg-white border-zinc-200 text-zinc-600 shadow-sm')}`}
                 >
                   <RefreshCw size={14} className={recorrente ? 'animate-spin-slow' : ''} />
                   {recorrente ? 'Gasto Recorrente Ativado' : 'Marcar como Recorrente?'}
                 </button>

                 <div className="grid grid-cols-4 gap-2">
                    {['PIX', 'Crédito', 'Débito', 'Dinheiro'].map(f => (
                      <button key={f} onClick={() => setFormaPagamento(f)} className={`py-2 rounded-lg text-[9px] font-black uppercase border transition-all ${formaPagamento === f ? 'bg-indigo-600 border-indigo-500 text-white' : (darkMode ? 'bg-zinc-950 border-zinc-800 text-zinc-500' : 'bg-white border-zinc-200 text-zinc-600 shadow-sm')}`}>{f}</button>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* CHAT IA */}
      <div className="fixed bottom-24 right-6 z-[60] flex flex-col items-end">
        {isChatOpen && (
          <div className={`w-[300px] h-[450px] mb-4 rounded-3xl shadow-2xl border flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 ${darkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200 text-zinc-900'}`}>
            <div className="bg-indigo-600 p-4 flex justify-between items-center text-white shadow-lg"><div className="flex items-center gap-2"><div className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-lg"></div><span className="text-[10px] font-black uppercase text-white tracking-widest">Guru IA</span></div><div className="flex gap-2"><button onClick={limparChat} className="text-white/50 text-[9px] uppercase font-bold hover:text-white transition-colors">Limpar</button><button onClick={() => setIsChatOpen(false)}><X size={16}/></button></div></div>
            <div ref={scrollRef} className={`flex-1 overflow-y-auto p-4 space-y-4 text-[11px] scroll-smooth ${darkMode ? 'text-zinc-100' : 'text-zinc-800'}`}>
              {mensagens.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] p-3 ${msg.role === 'user' ? 'bg-indigo-600 rounded-2xl rounded-tr-none text-white font-bold' : (darkMode ? 'bg-zinc-800 rounded-2xl rounded-tl-none border border-zinc-700 text-zinc-300' : 'bg-zinc-100 rounded-2xl rounded-tl-none border border-zinc-200 text-zinc-800')}`}>{msg.content}</div></div>
              ))}
              {loadingIA && <p className="text-[9px] text-indigo-400 font-black uppercase animate-pulse">Consultando...</p>}
            </div>
            <div className={`p-3 flex gap-2 border-t ${darkMode ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
              <input value={perguntaIA} onChange={e => setPerguntaIA(e.target.value)} onKeyDown={e => e.key === 'Enter' && perguntarParaIA()} placeholder="Dúvida?" className={`flex-1 p-2.5 rounded-xl text-[10px] outline-none border focus:border-indigo-500 transition-all ${darkMode ? 'bg-zinc-900 text-white border-zinc-800' : 'bg-white text-zinc-900 border-zinc-300'}`} />
              <button onClick={perguntarParaIA} className="bg-indigo-600 px-4 rounded-xl font-bold text-[10px] text-white shadow-lg">OK</button>
            </div>
          </div>
        )}
        <button onClick={() => setIsChatOpen(!isChatOpen)} className="bg-indigo-600 w-12 h-12 rounded-full text-white flex items-center justify-center shadow-lg"><MessageSquare size={22}/></button>
      </div>

      <nav className={`fixed bottom-0 left-0 right-0 p-6 flex justify-around items-center z-50 border-t ${darkMode ? 'bg-zinc-950/95 border-zinc-900' : 'bg-white/95 border-zinc-100'} backdrop-blur-xl shadow-2xl`}>
        <button onClick={() => setAbaAtiva('home')} className={`${abaAtiva === 'home' ? 'text-emerald-400 scale-110' : 'text-zinc-600'} transition-all`}><Home size={22}/></button>
        <button onClick={() => setAbaAtiva('analise')} className={`${abaAtiva === 'analise' ? 'text-emerald-400 scale-110' : 'text-zinc-600'} transition-all`}><PieIcon size={22}/></button>
        <button onClick={() => setAbaAtiva('transacoes')} className={`${abaAtiva === 'transacoes' ? 'text-emerald-400 scale-110' : 'text-zinc-600'} transition-all`}><List size={22}/></button>
        <button onClick={() => setAbaAtiva('ajustes')} className={`${abaAtiva === 'ajustes' ? 'text-emerald-400 scale-110' : 'text-zinc-600'} transition-all`}><Settings size={22}/></button>
      </nav>

    </main>
  );
}
