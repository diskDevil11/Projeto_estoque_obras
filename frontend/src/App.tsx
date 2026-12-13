import { useEffect, useState } from 'react';
import * as api from './api';
import Modal, { Field } from './Modal';

const cores = { VERMELHO: 'bg-red-500', AMARELO: 'bg-yellow-400', VERDE: 'bg-green-500' };
const FUNCOES: api.Funcao[] = ['ALMOXARIFADO', 'ENGENHARIA', 'ADMINISTRATIVO'];
type ModalState = { title: string; fields: Field[]; onSubmit: (v: Record<string, string>) => Promise<unknown> } | null;

export default function App() {
  const [user, setUser] = useState<api.Me | null>(null);
  const [tela, setTela] = useState<'login' | 'cadastro'>('login');
  const [aba, setAba] = useState<'estoque' | 'usuarios' | 'perfil'>('estoque');
  const [mats, setMats] = useState<api.Material[]>([]);
  const [hist, setHist] = useState<api.Movement[]>([]);
  const [lista, setLista] = useState<api.UserRow[]>([]);
  const [modal, setModal] = useState<ModalState>(null);
  const [erro, setErro] = useState('');
  const [info, setInfo] = useState('');

  const recarregar = async () => {
    setMats(await api.listar()); setHist(await api.historico());
    if (user?.funcao === 'ADMINISTRATIVO') setLista(await api.users());
  };
  useEffect(() => { if (user) recarregar().catch(e => alert(e.message)); }, [user]);

  async function entrar(f: FormData) {
    try {
      const { token } = await api.login(String(f.get('cpf')), String(f.get('senha')));
      api.setToken(token); setUser(await api.me()); setErro(''); setAba('estoque');
    } catch (e) { setErro((e as Error).message); }
  }
  async function cadastrar(f: FormData) {
    try {
      const r = await api.register({
        cpf: String(f.get('cpf')), nome: String(f.get('nome')),
        funcao: String(f.get('funcao')) as api.Funcao, senha: String(f.get('senha')),
      });
      setErro('');
      setInfo(r.confirmado ? 'Primeiro usuário: você é Administrativo. Já pode entrar.' : 'Cadastro enviado! Aguarde o Administrativo confirmar sua função.');
      setTela('login');
    } catch (e) { setErro((e as Error).message); }
  }
  const sair = () => { api.setToken(''); setUser(null); setMats([]); setHist([]); };
  const abrir = (m: ModalState) => setModal(m);
  const apos = (fn: (v: Record<string, string>) => Promise<unknown>) => async (v: Record<string, string>) => { await fn(v); await recarregar(); };

  // ---------- telas de entrada ----------
  if (!user) return (
    <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); tela === 'login' ? entrar(f) : cadastrar(f); }}
      className="max-w-xs mx-auto mt-20 space-y-3 p-4">
      <h1 className="text-xl font-bold">{tela === 'login' ? 'Login geral' : 'Cadastro de usuário'}</h1>
      {tela === 'cadastro' && <input name="nome" placeholder="Nome" required className="border p-2 w-full" />}
      <input name="cpf" placeholder="CPF (11 números)" required className="border p-2 w-full" />
      {tela === 'cadastro' && (
        <select name="funcao" className="border p-2 w-full">{FUNCOES.map(f => <option key={f}>{f}</option>)}</select>
      )}
      <input name="senha" type="password" placeholder="Senha (mín. 8 caracteres)" required className="border p-2 w-full" />
      <button className="bg-blue-600 text-white p-2 w-full rounded">{tela === 'login' ? 'Entrar' : 'Cadastrar'}</button>
      <button type="button" className="text-sm text-blue-700 underline" onClick={() => { setTela(tela === 'login' ? 'cadastro' : 'login'); setErro(''); setInfo(''); }}>
        {tela === 'login' ? 'Criar conta' : 'Já tenho conta'}
      </button>
      <p className="text-red-600 text-sm">{erro}</p>
      <p className="text-green-700 text-sm">{info}</p>
    </form>
  );

  // ---------- ações do estoque (por perfil) ----------
  const f = user.funcao;
  const movimentar = (m: api.Material) => {
    if (f === 'ALMOXARIFADO') abrir({ title: `${m.cod} – Entrada/Saída`, fields: [
      { name: 'tipo', label: 'Tipo', options: ['ENTRADA', 'SAIDA'] },
      { name: 'qtd', label: 'Quantidade', type: 'number', required: true }],
      onSubmit: apos(v => api.movimentar(m.cod, v.tipo as 'ENTRADA' | 'SAIDA', Number(v.qtd))) });
    else if (f === 'ENGENHARIA') abrir({ title: `${m.cod} – Mínimo e máximo`, fields: [
      { name: 'min', label: 'Estoque mínimo', type: 'number', value: m.estoqueMinimo, required: true },
      { name: 'max', label: 'Estoque máximo', type: 'number', value: m.estoqueMaximo, required: true }],
      onSubmit: apos(v => api.limites(m.cod, Number(v.min), Number(v.max))) });
    else abrir({ title: `${m.cod} – Solicitação`, fields: [
      { name: 'sol', label: 'Já foi solicitado?', options: ['Não', 'Sim'], value: m.solicitado ? 'Sim' : 'Não' },
      { name: 'prev', label: 'Previsão de entrega', type: 'date', value: m.previsaoEntrega ?? '' }],
      onSubmit: apos(v => api.solicitar(m.cod, v.sol === 'Sim', v.prev)) });
  };
  const novo = () => abrir({ title: 'Novo material', fields: [
    { name: 'nome', label: 'Nome', required: true }, { name: 'categoria', label: 'Categoria', required: true },
    { name: 'qtd', label: 'Quantidade inicial', type: 'number', value: 0, required: true },
    { name: 'min', label: 'Estoque mínimo', type: 'number', required: true },
    { name: 'max', label: 'Estoque máximo', type: 'number', required: true }],
    onSubmit: apos(v => api.criarMaterial({ nome: v.nome, categoria: v.categoria, quantidade: Number(v.qtd), minimo: Number(v.min), maximo: Number(v.max) })) });
  const editar = (m: api.Material) => abrir({ title: `Editar ${m.cod}`, fields: [
    { name: 'nome', label: 'Nome', value: m.nome, required: true }, { name: 'categoria', label: 'Categoria', value: m.categoria, required: true }],
    onSubmit: apos(v => api.editarMaterial(m.cod, { nome: v.nome, categoria: v.categoria })) });
  const excluir = async (m: api.Material) => {
    if (!confirm(`Excluir ${m.cod} – ${m.nome}?`)) return;
    try { await api.excluirMaterial(m.cod); await recarregar(); } catch (e) { alert((e as Error).message); }
  };
  const editarPerfil = () => abrir({ title: 'Editar perfil', fields: [
    { name: 'nome', label: 'Nome', value: user.nome, required: true },
    { name: 'atual', label: 'Senha atual (só para trocar a senha)', type: 'password' },
    { name: 'nova', label: 'Nova senha (opcional, mín. 8)', type: 'password' }],
    onSubmit: async v => { await api.updateMe({ nome: v.nome, senhaAtual: v.atual || undefined, novaSenha: v.nova || undefined }); setUser(await api.me()); } });
  const confirmar = async (id: string) => { try { await api.confirmUser(id); setLista(await api.users()); } catch (e) { alert((e as Error).message); } };

  const n = (s: api.Material['status']) => mats.filter(m => m.status === s).length;
  const podeCriar = f === 'ENGENHARIA' || f === 'ADMINISTRATIVO';
  const aba2 = (id: typeof aba, txt: string) => (
    <button onClick={() => setAba(id)} className={`px-3 py-1 rounded ${aba === id ? 'bg-blue-600 text-white' : 'border'}`}>{txt}</button>
  );

  return (
    <main className="max-w-5xl mx-auto p-6">
      <header className="flex flex-wrap gap-2 items-center justify-between mb-5">
        <div className="flex gap-2">{aba2('estoque', 'Estoque')}{f === 'ADMINISTRATIVO' && aba2('usuarios', 'Usuários')}{aba2('perfil', 'Meu perfil')}</div>
        <div className="text-sm">{user.nome} ({f}) <button onClick={sair} className="ml-2 border px-2 py-1 rounded">Sair</button></div>
      </header>

      {aba === 'estoque' && <>
        <div className="grid grid-cols-3 gap-3 mb-6 text-center">
          {(['VERMELHO', 'AMARELO', 'VERDE'] as const).map(s => (
            <div key={s} className={`${cores[s]} text-white rounded p-3`}><b className="text-2xl">{n(s)}</b><br />{s}</div>))}
        </div>
        {podeCriar && <button onClick={novo} className="bg-green-600 text-white px-3 py-1 rounded mb-3">+ Novo material</button>}
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="text-left"><th>Código</th><th>Nome</th><th>Categoria</th><th>Qtd</th><th>Mín</th><th>Máx</th><th>Previsão</th><th>Solicitado</th><th /></tr></thead>
          <tbody>{mats.map(m => (
            <tr key={m.cod} className="border-t">
              <td>{m.cod}</td><td>{m.nome}</td><td>{m.categoria}</td><td>{m.quantidade}</td><td>{m.estoqueMinimo}</td><td>{m.estoqueMaximo}</td>
              <td>{m.previsaoEntrega ?? '—'}</td><td>{m.solicitado ? 'Sim' : 'Não'}</td>
              <td className="whitespace-nowrap py-1">
                <span className={`inline-block w-3 h-3 rounded-full mr-2 ${cores[m.status]}`} />
                <button onClick={() => movimentar(m)} className="bg-blue-600 text-white px-2 py-1 rounded mr-1">movimentar</button>
                {podeCriar && <button onClick={() => editar(m)} className="border px-2 py-1 rounded mr-1">editar</button>}
                {f === 'ADMINISTRATIVO' && <button onClick={() => excluir(m)} className="border border-red-500 text-red-600 px-2 py-1 rounded">excluir</button>}
              </td>
            </tr>))}
          </tbody>
        </table></div>
        <h2 className="font-bold mt-6 mb-2">Últimos 30 dias</h2>
        <ul className="text-sm text-gray-600">{hist.map(h => <li key={h.id}>{new Date(h.criadoEm).toLocaleString('pt-BR')} – {h.materialCod}: {h.descricao}</li>)}</ul>
      </>}

      {aba === 'usuarios' && (
        <table className="w-full text-sm">
          <thead><tr className="text-left"><th>Nome</th><th>CPF</th><th>Função</th><th>Situação</th><th /></tr></thead>
          <tbody>{lista.map(u => (
            <tr key={u.id} className="border-t">
              <td>{u.nome}</td><td>{u.cpf}</td><td>{u.funcao}</td><td>{u.confirmado ? 'Confirmado' : 'Pendente'}</td>
              <td>{!u.confirmado && <button onClick={() => confirmar(u.id)} className="bg-green-600 text-white px-2 py-1 rounded">Confirmar</button>}</td>
            </tr>))}
          </tbody>
        </table>
      )}

      {aba === 'perfil' && (
        <div className="space-y-2 text-sm">
          <p><b>Nome:</b> {user.nome}</p><p><b>CPF:</b> {user.cpf}</p><p><b>Função:</b> {user.funcao}</p>
          <button onClick={editarPerfil} className="bg-blue-600 text-white px-3 py-1 rounded">Editar perfil</button>
        </div>
      )}

      {modal && <Modal title={modal.title} fields={modal.fields} onSubmit={modal.onSubmit} onClose={() => setModal(null)} />}
    </main>
  );
}
