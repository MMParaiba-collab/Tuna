export type SituacaoEstoque = 'em_alta' | 'sem_tendencia' | 'encalhado';
export type NivelCliente = 'Iniciante' | 'Intermediário' | 'Profissional';

export const NIVEIS_CLIENTE: NivelCliente[] = ['Iniciante', 'Intermediário', 'Profissional'];

// ==========================================
// Linhas das tabelas do banco (espelham o SQLite)
// ==========================================

export interface ProdutoRow {
  id: number;
  codigo: string;
  nome: string;
  categoria: string;
  marca: string | null;
  preco: number;
  quantidade: number;
  data_atualizacao: string;
}

export interface PrecoConcorrenteRow {
  id: number;
  produto_id: number;
  concorrente: string;
  preco: number;
  fonte: string;
  data_coleta: string;
}

export interface ClienteRow {
  id: number;
  nome: string;
  telefone: string | null;
  email: string | null;
  nivel: NivelCliente;
  data_atualizacao: string;
}

export interface TendenciaRow {
  id: number;
  categoria: string;
  marca: string | null;
  indice_popularidade: number;
  fonte: string;
  data_coleta: string;
}

export interface VendaRow {
  id: number;
  cliente_id: number;
  data_venda: string;
  total: number;
}

export interface ItemVendaRow {
  id: number;
  venda_id: number;
  produto_id: number;
  quantidade: number;
  preco_unitario: number;
}

export interface SyncLogRow {
  id: number;
  tipo: string;
  data_sync: string;
  status: string;
  registros: number;
}

export interface Tabelas {
  produto: ProdutoRow[];
  preco_concorrente: PrecoConcorrenteRow[];
  cliente: ClienteRow[];
  tendencia: TendenciaRow[];
  venda: VendaRow[];
  item_venda: ItemVendaRow[];
  sync_log: SyncLogRow[];
}

// Dados enviados pelos formulários (sem id / data_atualizacao)
export type ProdutoInput = Omit<ProdutoRow, 'id' | 'data_atualizacao'>;
export type PrecoConcorrenteInput = Omit<PrecoConcorrenteRow, 'id'>;
export type ClienteInput = Omit<ClienteRow, 'id' | 'data_atualizacao'>;

// ==========================================
// Modelos de exibição (calculados a partir das tabelas)
// ==========================================

export interface Produto {
  id: number;
  codigo: string;
  nome: string;
  categoria: string;
  marca: string | null;
  precoLoja: number;
  /** Menor preço encontrado nos concorrentes (null se não houver coleta) */
  precoMercado: number | null;
  fonteMercado: string | null;
  quantidadeEstoque: number;
  estoqueMinimo: number;
  diasSemVenda: number;
  vendasUltimos30Dias: number;
  indiceTendencia: number;
  situacao: SituacaoEstoque;
}

export interface Cliente {
  id: number;
  nome: string;
  iniciais: string;
  nivel: NivelCliente;
  /** null quando o cliente ainda não tem compras registradas */
  diasUltimaCompra: number | null;
  totalGasto: number;
  ativo30Dias: boolean;
  sugestaoCompra: string;
}

export interface SincronizacaoStatus {
  ultimaAtualizacao: string;
  modoOffline: boolean;
}

export interface ResultadoImportacao {
  inseridos: number;
  atualizados: number;
}
