export type Funcao = 'ALMOXARIFADO' | 'ENGENHARIA' | 'ADMINISTRATIVO';
export type Material = {
  cod: string; nome: string; categoria: string; quantidade: number;
  estoqueMinimo: number; estoqueMaximo: number; previsaoEntrega: string | null;
  solicitado: boolean; status: 'VERMELHO' | 'AMARELO' | 'VERDE';
};
export type Movement = { id: number; materialCod: string; descricao: string; criadoEm: string };
export type Me = { id: string; nome: string; cpf: string; funcao: Funcao };
export type UserRow = { id: string; nome: string; cpf: string; funcao: Funcao; confirmado: boolean };

let token = '';
export const setToken = (t: string) => { token = t; };

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch('/api' + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    const msg = Array.isArray(body.message) ? body.message.join('; ') : body.message;
    throw new Error(msg ?? (r.status === 403 ? 'Sem permissão' : 'Erro'));
  }
  return r.json();
}
const send = (method: string, body?: unknown) => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

// auth / perfil
export const login = (cpf: string, senha: string) => req<{ token: string }>('/auth/login', send('POST', { cpf, senha }));
export const register = (d: { cpf: string; nome: string; funcao: Funcao; senha: string }) =>
  req<{ confirmado: boolean; funcao: Funcao }>('/auth/register', send('POST', d));
export const me = () => req<Me>('/auth/me');
export const updateMe = (d: { nome?: string; senhaAtual?: string; novaSenha?: string }) => req('/auth/me', send('PATCH', d));
export const users = () => req<UserRow[]>('/auth/users');
export const confirmUser = (id: string) => req(`/auth/confirm/${id}`, send('PATCH'));

// materiais
export const listar = () => req<Material[]>('/materials');
export const historico = () => req<Movement[]>('/materials/history/30d');
export const criarMaterial = (d: { nome: string; categoria: string; quantidade: number; minimo: number; maximo: number }) =>
  req('/materials', send('POST', d));
export const editarMaterial = (cod: string, d: { nome: string; categoria: string }) => req(`/materials/${cod}`, send('PATCH', d));
export const excluirMaterial = (cod: string) => req(`/materials/${cod}`, send('DELETE'));
export const movimentar = (cod: string, tipo: 'ENTRADA' | 'SAIDA', quantidade: number) =>
  req(`/materials/${cod}/movements`, send('POST', { tipo, quantidade }));
export const limites = (cod: string, minimo: number, maximo: number) =>
  req(`/materials/${cod}/limits`, send('PATCH', { minimo, maximo }));
export const solicitar = (cod: string, solicitado: boolean, previsaoEntrega?: string) =>
  req(`/materials/${cod}/request`, send('PATCH', { solicitado, previsaoEntrega: previsaoEntrega || undefined }));
