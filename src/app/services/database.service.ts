import { Injectable, computed, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection, capSQLiteSet } from '@capacitor-community/sqlite';
import {
  Cliente,
  ClienteInput,
  ClienteRow,
  NivelCliente,
  PrecoConcorrenteInput,
  PrecoConcorrenteRow,
  Produto,
  ProdutoInput,
  ProdutoRow,
  ResultadoImportacao,
  SincronizacaoStatus,
  SituacaoEstoque,
  Tabelas,
  TendenciaRow,
} from '../models/tuna.models';

/** Regras de negócio usadas nas análises */
export const ESTOQUE_MINIMO = 2;
export const DIAS_PARA_ENCALHADO = 60;
export const INDICE_EM_ALTA = 70;
export const MARGEM_TOLERADA = 10;

/** Tipo do registro em sync_log que marca a carga dos dados de exemplo */
const TIPO_CARGA_INICIAL = 'CARGA_INICIAL';
const WEB_STORAGE_KEY = 'tuna_db_web_v2';

const TABELAS_VAZIAS: Tabelas = {
  produto: [],
  preco_concorrente: [],
  cliente: [],
  tendencia: [],
  venda: [],
  item_venda: [],
  sync_log: [],
};

type NomeTabela = keyof Tabelas;

@Injectable({
  providedIn: 'root',
})
export class DatabaseService {
  private sqlite: SQLiteConnection | null = null;
  private db: SQLiteDBConnection | null = null;
  private readonly dbName = 'tuna_db';
  private isNative = false;
  private inicializacao: Promise<void>;

  /** Conteúdo atual de todas as tabelas (fonte única de verdade para as telas) */
  private readonly tabelas = signal<Tabelas>(TABELAS_VAZIAS);
  public readonly pronto = signal(false);
  public readonly erroInicializacao = signal<string | null>(null);

  // ==========================================
  // DADOS BRUTOS (para as telas de cadastro)
  // ==========================================
  public readonly produtosRows = computed(() =>
    [...this.tabelas().produto].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  );
  public readonly clientesRows = computed(() =>
    [...this.tabelas().cliente].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  );
  public readonly precosRows = computed(() =>
    [...this.tabelas().preco_concorrente].sort((a, b) => b.data_coleta.localeCompare(a.data_coleta) || b.id - a.id)
  );
  public readonly syncLogs = computed(() => [...this.tabelas().sync_log].sort((a, b) => b.id - a.id));

  // ==========================================
  // DADOS CALCULADOS (análises das telas)
  // ==========================================
  public readonly produtos = computed<Produto[]>(() => this.calcularProdutos(this.tabelas()));
  public readonly clientes = computed<Cliente[]>(() => this.calcularClientes(this.tabelas()));

  /** Tendências fortes de mercado cuja marca/categoria a loja ainda não tem */
  public readonly oportunidades = computed<TendenciaRow[]>(() => {
    const { tendencia, produto } = this.tabelas();
    return tendencia
      .filter(t => t.indice_popularidade >= INDICE_EM_ALTA)
      .filter(t => !produto.some(p =>
        p.categoria === t.categoria && (!t.marca || (p.marca ?? '').toLowerCase() === t.marca.toLowerCase())
      ))
      .sort((a, b) => b.indice_popularidade - a.indice_popularidade);
  });

  public readonly status = computed<SincronizacaoStatus>(() => {
    const ultimo = this.syncLogs().find(l => l.status === 'SUCESSO');
    return {
      ultimaAtualizacao: ultimo ? `Atualizado em ${this.formatarDataHoraCurta(ultimo.data_sync)}` : 'Dados locais',
      modoOffline: !this.verificarInternet(),
    };
  });

  constructor() {
    this.inicializacao = this.inicializarBanco();
  }

  /** Aguarda o banco estar pronto (útil antes de gravar) */
  public aguardarPronto(): Promise<void> {
    return this.inicializacao;
  }

  private async inicializarBanco(): Promise<void> {
    try {
      const platform = Capacitor.getPlatform();
      this.isNative = platform === 'android' || platform === 'ios';

      if (this.isNative) {
        // --- AMBIENTE NATIVO (ANDROID/APK): SQLite real via @capacitor-community/sqlite ---
        this.sqlite = new SQLiteConnection(CapacitorSQLite);
        const consistente = (await this.sqlite.checkConnectionsConsistency()).result;
        const existe = (await this.sqlite.isConnection(this.dbName, false)).result;
        this.db = consistente && existe
          ? await this.sqlite.retrieveConnection(this.dbName, false)
          : await this.sqlite.createConnection(this.dbName, false, 'no-encryption', 1, false);
        await this.db.open();

        await this.criarTabelasSQLite();
        await this.verificarSeedSQLite();
      } else {
        // --- AMBIENTE WEB (ionic serve): simula as tabelas no localStorage ---
        this.verificarSeedWeb();
      }

      await this.recarregar();
    } catch (error) {
      console.error('Erro ao inicializar banco de dados:', error);
      this.erroInicializacao.set(this.mensagemErro(error));
    } finally {
      this.pronto.set(true);
    }
  }

  // ==========================================
  // SQLITE: CRIAÇÃO DAS TABELAS E SEED
  // ==========================================
  private async criarTabelasSQLite(): Promise<void> {
    const schema = `
      CREATE TABLE IF NOT EXISTS produto (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        codigo TEXT UNIQUE NOT NULL,
        nome TEXT NOT NULL,
        categoria TEXT NOT NULL,
        marca TEXT,
        preco REAL NOT NULL,
        quantidade INTEGER NOT NULL DEFAULT 0,
        data_atualizacao TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tendencia (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        categoria TEXT NOT NULL,
        marca TEXT,
        indice_popularidade REAL NOT NULL,
        fonte TEXT NOT NULL,
        data_coleta TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS preco_concorrente (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        produto_id INTEGER NOT NULL,
        concorrente TEXT NOT NULL,
        preco REAL NOT NULL,
        fonte TEXT NOT NULL,
        data_coleta TEXT NOT NULL,
        FOREIGN KEY (produto_id) REFERENCES produto(id)
      );
      CREATE TABLE IF NOT EXISTS cliente (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        telefone TEXT UNIQUE,
        email TEXT,
        nivel TEXT,
        data_atualizacao TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS venda (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cliente_id INTEGER NOT NULL,
        data_venda TEXT NOT NULL,
        total REAL NOT NULL,
        FOREIGN KEY (cliente_id) REFERENCES cliente(id)
      );
      CREATE TABLE IF NOT EXISTS item_venda (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        venda_id INTEGER NOT NULL,
        produto_id INTEGER NOT NULL,
        quantidade INTEGER NOT NULL,
        preco_unitario REAL NOT NULL,
        FOREIGN KEY (venda_id) REFERENCES venda(id),
        FOREIGN KEY (produto_id) REFERENCES produto(id)
      );
      CREATE TABLE IF NOT EXISTS sync_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tipo TEXT NOT NULL,
        data_sync TEXT NOT NULL,
        status TEXT NOT NULL,
        registros INTEGER NOT NULL DEFAULT 0
      );
      DROP TABLE IF EXISTS app_meta;
    `;
    await this.db!.execute(schema);
  }

  /**
   * Popula o banco na primeira execução. A carga inicial fica registrada no sync_log;
   * bancos da versão anterior (v1.0.0), que não têm esse registro, são recriados com os dados novos.
   */
  private async verificarSeedSQLite(): Promise<void> {
    const res = await this.db!.query(`SELECT COUNT(*) AS total FROM sync_log WHERE tipo = ?;`, [TIPO_CARGA_INICIAL]);
    if ((res.values?.[0]?.['total'] ?? 0) === 0) {
      await this.popularSeedSQLite();
    }
  }

  private async popularSeedSQLite(): Promise<void> {
    const seed = this.gerarSeed();
    const set: capSQLiteSet[] = [
      { statement: 'DELETE FROM item_venda;', values: [] },
      { statement: 'DELETE FROM venda;', values: [] },
      { statement: 'DELETE FROM preco_concorrente;', values: [] },
      { statement: 'DELETE FROM tendencia;', values: [] },
      { statement: 'DELETE FROM sync_log;', values: [] },
      { statement: 'DELETE FROM cliente;', values: [] },
      { statement: 'DELETE FROM produto;', values: [] },
      { statement: `DELETE FROM sqlite_sequence;`, values: [] },
    ];

    for (const p of seed.produto) {
      set.push({
        statement: `INSERT INTO produto (id, codigo, nome, categoria, marca, preco, quantidade, data_atualizacao) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        values: [p.id, p.codigo, p.nome, p.categoria, p.marca, p.preco, p.quantidade, p.data_atualizacao],
      });
    }
    for (const c of seed.cliente) {
      set.push({
        statement: `INSERT INTO cliente (id, nome, telefone, email, nivel, data_atualizacao) VALUES (?, ?, ?, ?, ?, ?);`,
        values: [c.id, c.nome, c.telefone, c.email, c.nivel, c.data_atualizacao],
      });
    }
    for (const pc of seed.preco_concorrente) {
      set.push({
        statement: `INSERT INTO preco_concorrente (id, produto_id, concorrente, preco, fonte, data_coleta) VALUES (?, ?, ?, ?, ?, ?);`,
        values: [pc.id, pc.produto_id, pc.concorrente, pc.preco, pc.fonte, pc.data_coleta],
      });
    }
    for (const t of seed.tendencia) {
      set.push({
        statement: `INSERT INTO tendencia (id, categoria, marca, indice_popularidade, fonte, data_coleta) VALUES (?, ?, ?, ?, ?, ?);`,
        values: [t.id, t.categoria, t.marca, t.indice_popularidade, t.fonte, t.data_coleta],
      });
    }
    for (const v of seed.venda) {
      set.push({
        statement: `INSERT INTO venda (id, cliente_id, data_venda, total) VALUES (?, ?, ?, ?);`,
        values: [v.id, v.cliente_id, v.data_venda, v.total],
      });
    }
    for (const i of seed.item_venda) {
      set.push({
        statement: `INSERT INTO item_venda (id, venda_id, produto_id, quantidade, preco_unitario) VALUES (?, ?, ?, ?, ?);`,
        values: [i.id, i.venda_id, i.produto_id, i.quantidade, i.preco_unitario],
      });
    }
    for (const s of seed.sync_log) {
      set.push({
        statement: `INSERT INTO sync_log (id, tipo, data_sync, status, registros) VALUES (?, ?, ?, ?, ?);`,
        values: [s.id, s.tipo, s.data_sync, s.status, s.registros],
      });
    }
    // Tudo em uma única transação: ou grava tudo, ou nada (RNF03)
    await this.db!.executeSet(set, true);
  }

  // ==========================================
  // LEITURA
  // ==========================================
  /** Lê todas as tabelas do banco e atualiza as telas */
  public async recarregar(): Promise<void> {
    if (this.isNative && this.db) {
      const ler = async <T>(sql: string): Promise<T[]> => ((await this.db!.query(sql)).values ?? []) as T[];
      this.tabelas.set({
        produto: await ler('SELECT * FROM produto;'),
        preco_concorrente: await ler('SELECT * FROM preco_concorrente;'),
        cliente: await ler('SELECT * FROM cliente;'),
        tendencia: await ler('SELECT * FROM tendencia;'),
        venda: await ler('SELECT * FROM venda;'),
        item_venda: await ler('SELECT * FROM item_venda;'),
        sync_log: await ler('SELECT * FROM sync_log;'),
      });
    } else {
      this.tabelas.set(this.lerWeb());
    }
  }

  // ==========================================
  // CRUD: PRODUTO
  // ==========================================
  public async salvarProduto(dados: ProdutoInput, id?: number): Promise<void> {
    await this.aguardarPronto();
    const codigo = dados.codigo.trim();
    if (this.tabelas().produto.some(p => p.codigo.toLowerCase() === codigo.toLowerCase() && p.id !== id)) {
      throw new Error(`Já existe um produto com o código "${codigo}".`);
    }
    const linha = { ...dados, codigo, marca: dados.marca?.trim() || null, data_atualizacao: this.hojeISO() };

    if (this.isNative && this.db) {
      if (id) {
        await this.db.run(
          `UPDATE produto SET codigo = ?, nome = ?, categoria = ?, marca = ?, preco = ?, quantidade = ?, data_atualizacao = ? WHERE id = ?;`,
          [linha.codigo, linha.nome, linha.categoria, linha.marca, linha.preco, linha.quantidade, linha.data_atualizacao, id]
        );
      } else {
        await this.db.run(
          `INSERT INTO produto (codigo, nome, categoria, marca, preco, quantidade, data_atualizacao) VALUES (?, ?, ?, ?, ?, ?, ?);`,
          [linha.codigo, linha.nome, linha.categoria, linha.marca, linha.preco, linha.quantidade, linha.data_atualizacao]
        );
      }
    } else {
      this.salvarLinhaWeb('produto', linha, id);
    }
    await this.recarregar();
  }

  /** Quantos registros dependem do produto (removidos junto na exclusão) */
  public dependenciasProduto(id: number): { precos: number; itensVenda: number } {
    const t = this.tabelas();
    return {
      precos: t.preco_concorrente.filter(p => p.produto_id === id).length,
      itensVenda: t.item_venda.filter(i => i.produto_id === id).length,
    };
  }

  public async excluirProduto(id: number): Promise<void> {
    await this.aguardarPronto();
    if (this.isNative && this.db) {
      await this.db.executeSet([
        { statement: 'DELETE FROM preco_concorrente WHERE produto_id = ?;', values: [id] },
        { statement: 'DELETE FROM item_venda WHERE produto_id = ?;', values: [id] },
        { statement: 'DELETE FROM produto WHERE id = ?;', values: [id] },
      ], true);
    } else {
      const t = this.lerWeb();
      t.preco_concorrente = t.preco_concorrente.filter(p => p.produto_id !== id);
      t.item_venda = t.item_venda.filter(i => i.produto_id !== id);
      t.produto = t.produto.filter(p => p.id !== id);
      this.gravarWeb(t);
    }
    await this.recarregar();
  }

  // ==========================================
  // CRUD: PREÇO DE CONCORRENTE
  // ==========================================
  public async salvarPrecoConcorrente(dados: PrecoConcorrenteInput, id?: number): Promise<void> {
    await this.aguardarPronto();
    if (!this.tabelas().produto.some(p => p.id === dados.produto_id)) {
      throw new Error('Selecione um produto válido.');
    }
    const linha = { ...dados, concorrente: dados.concorrente.trim(), fonte: dados.fonte.trim() };

    if (this.isNative && this.db) {
      if (id) {
        await this.db.run(
          `UPDATE preco_concorrente SET produto_id = ?, concorrente = ?, preco = ?, fonte = ?, data_coleta = ? WHERE id = ?;`,
          [linha.produto_id, linha.concorrente, linha.preco, linha.fonte, linha.data_coleta, id]
        );
      } else {
        await this.db.run(
          `INSERT INTO preco_concorrente (produto_id, concorrente, preco, fonte, data_coleta) VALUES (?, ?, ?, ?, ?);`,
          [linha.produto_id, linha.concorrente, linha.preco, linha.fonte, linha.data_coleta]
        );
      }
    } else {
      this.salvarLinhaWeb('preco_concorrente', linha, id);
    }
    await this.recarregar();
  }

  public async excluirPrecoConcorrente(id: number): Promise<void> {
    await this.aguardarPronto();
    if (this.isNative && this.db) {
      await this.db.run('DELETE FROM preco_concorrente WHERE id = ?;', [id]);
    } else {
      const t = this.lerWeb();
      t.preco_concorrente = t.preco_concorrente.filter(p => p.id !== id);
      this.gravarWeb(t);
    }
    await this.recarregar();
  }

  // ==========================================
  // CRUD: CLIENTE
  // ==========================================
  public async salvarCliente(dados: ClienteInput, id?: number): Promise<void> {
    await this.aguardarPronto();
    const telefone = dados.telefone?.trim() || null;
    if (telefone && this.tabelas().cliente.some(c => c.telefone === telefone && c.id !== id)) {
      throw new Error(`O telefone ${telefone} já está cadastrado para outro cliente.`);
    }
    const linha = {
      ...dados,
      nome: dados.nome.trim(),
      telefone,
      email: dados.email?.trim() || null,
      data_atualizacao: this.hojeISO(),
    };

    if (this.isNative && this.db) {
      if (id) {
        await this.db.run(
          `UPDATE cliente SET nome = ?, telefone = ?, email = ?, nivel = ?, data_atualizacao = ? WHERE id = ?;`,
          [linha.nome, linha.telefone, linha.email, linha.nivel, linha.data_atualizacao, id]
        );
      } else {
        await this.db.run(
          `INSERT INTO cliente (nome, telefone, email, nivel, data_atualizacao) VALUES (?, ?, ?, ?, ?);`,
          [linha.nome, linha.telefone, linha.email, linha.nivel, linha.data_atualizacao]
        );
      }
    } else {
      this.salvarLinhaWeb('cliente', linha, id);
    }
    await this.recarregar();
  }

  public dependenciasCliente(id: number): { vendas: number } {
    return { vendas: this.tabelas().venda.filter(v => v.cliente_id === id).length };
  }

  public async excluirCliente(id: number): Promise<void> {
    await this.aguardarPronto();
    if (this.isNative && this.db) {
      await this.db.executeSet([
        { statement: 'DELETE FROM item_venda WHERE venda_id IN (SELECT id FROM venda WHERE cliente_id = ?);', values: [id] },
        { statement: 'DELETE FROM venda WHERE cliente_id = ?;', values: [id] },
        { statement: 'DELETE FROM cliente WHERE id = ?;', values: [id] },
      ], true);
    } else {
      const t = this.lerWeb();
      const vendasIds = t.venda.filter(v => v.cliente_id === id).map(v => v.id);
      t.item_venda = t.item_venda.filter(i => !vendasIds.includes(i.venda_id));
      t.venda = t.venda.filter(v => v.cliente_id !== id);
      t.cliente = t.cliente.filter(c => c.id !== id);
      this.gravarWeb(t);
    }
    await this.recarregar();
  }

  // ==========================================
  // IMPORTAÇÃO / SINCRONIZAÇÃO DO ESTOQUE (RF01)
  // ==========================================
  /**
   * Importa o arquivo de exportação do sistema da loja (assets/dados/importacao-estoque.json).
   * Produtos com código já existente são atualizados; os demais são incluídos.
   * Tudo ocorre em uma transação e o resultado é registrado em sync_log.
   */
  public async importarEstoque(): Promise<ResultadoImportacao> {
    await this.aguardarPronto();
    const resposta = await fetch('assets/dados/importacao-estoque.json', { cache: 'no-store' });
    if (!resposta.ok) {
      throw new Error('Arquivo de importação não encontrado.');
    }
    const arquivo = await resposta.json() as { produtos: Omit<ProdutoInput, never>[] };
    const itens = (arquivo.produtos ?? []).filter(p => p.codigo && p.nome && p.categoria);
    if (itens.length === 0) {
      throw new Error('O arquivo de importação não contém produtos válidos.');
    }

    const existentes = new Map(this.tabelas().produto.map(p => [p.codigo, p]));
    const hoje = this.hojeISO();
    const agora = this.agoraISO();
    let inseridos = 0;
    let atualizados = 0;

    if (this.isNative && this.db) {
      const set: capSQLiteSet[] = [];
      for (const p of itens) {
        const atual = existentes.get(p.codigo);
        if (atual) {
          atualizados++;
          set.push({
            statement: `UPDATE produto SET nome = ?, categoria = ?, marca = ?, preco = ?, quantidade = ?, data_atualizacao = ? WHERE id = ?;`,
            values: [p.nome, p.categoria, p.marca ?? null, p.preco, p.quantidade, hoje, atual.id],
          });
        } else {
          inseridos++;
          set.push({
            statement: `INSERT INTO produto (codigo, nome, categoria, marca, preco, quantidade, data_atualizacao) VALUES (?, ?, ?, ?, ?, ?, ?);`,
            values: [p.codigo, p.nome, p.categoria, p.marca ?? null, p.preco, p.quantidade, hoje],
          });
        }
      }
      set.push({
        statement: `INSERT INTO sync_log (tipo, data_sync, status, registros) VALUES (?, ?, ?, ?);`,
        values: ['IMPORTACAO_ESTOQUE', agora, 'SUCESSO', itens.length],
      });
      await this.db.executeSet(set, true);
    } else {
      const t = this.lerWeb();
      for (const p of itens) {
        const atual = t.produto.find(x => x.codigo === p.codigo);
        if (atual) {
          atualizados++;
          Object.assign(atual, { nome: p.nome, categoria: p.categoria, marca: p.marca ?? null, preco: p.preco, quantidade: p.quantidade, data_atualizacao: hoje });
        } else {
          inseridos++;
          t.produto.push({ id: this.proximoId(t.produto), codigo: p.codigo, nome: p.nome, categoria: p.categoria, marca: p.marca ?? null, preco: p.preco, quantidade: p.quantidade, data_atualizacao: hoje });
        }
      }
      t.sync_log.push({ id: this.proximoId(t.sync_log), tipo: 'IMPORTACAO_ESTOQUE', data_sync: agora, status: 'SUCESSO', registros: itens.length });
      this.gravarWeb(t);
    }

    await this.recarregar();
    return { inseridos, atualizados };
  }

  /** Apaga tudo e recria os dados de exemplo */
  public async resetarBanco(): Promise<void> {
    await this.aguardarPronto();
    if (this.isNative && this.db) {
      await this.popularSeedSQLite();
    } else {
      localStorage.removeItem(WEB_STORAGE_KEY);
      this.verificarSeedWeb();
    }
    await this.recarregar();
  }

  public verificarInternet(): boolean {
    return navigator.onLine;
  }

  // ==========================================
  // CÁLCULOS DAS ANÁLISES
  // ==========================================
  private calcularProdutos(t: Tabelas): Produto[] {
    const hoje = new Date();
    const dataVenda = new Map(t.venda.map(v => [v.id, v.data_venda]));

    return t.produto.map(p => {
      // Menor preço mais recente entre os concorrentes
      const ultimosPorConcorrente = new Map<string, PrecoConcorrenteRow>();
      t.preco_concorrente
        .filter(pc => pc.produto_id === p.id)
        .forEach(pc => {
          const atual = ultimosPorConcorrente.get(pc.concorrente);
          if (!atual || pc.data_coleta > atual.data_coleta || (pc.data_coleta === atual.data_coleta && pc.id > atual.id)) {
            ultimosPorConcorrente.set(pc.concorrente, pc);
          }
        });
      const maisBarato = [...ultimosPorConcorrente.values()].sort((a, b) => a.preco - b.preco)[0];

      // Vendas do produto
      const itens = t.item_venda.filter(i => i.produto_id === p.id);
      const datas = itens.map(i => dataVenda.get(i.venda_id)).filter((d): d is string => !!d);
      const ultimaVenda = datas.sort().at(-1);
      const vendas30 = itens
        .filter(i => this.diasEntre(dataVenda.get(i.venda_id) ?? '1970-01-01', hoje) <= 30)
        .reduce((s, i) => s + i.quantidade, 0);
      const diasSemVenda = this.diasEntre(ultimaVenda ?? p.data_atualizacao, hoje);

      // Tendência: marca + categoria, ou só a categoria
      const indice = this.indiceTendencia(t.tendencia, p.categoria, p.marca);

      let situacao: SituacaoEstoque = 'sem_tendencia';
      if (diasSemVenda >= DIAS_PARA_ENCALHADO && p.quantidade > 0) situacao = 'encalhado';
      else if (indice >= INDICE_EM_ALTA) situacao = 'em_alta';

      return {
        id: p.id,
        codigo: p.codigo,
        nome: p.nome,
        categoria: p.categoria,
        marca: p.marca,
        precoLoja: p.preco,
        precoMercado: maisBarato?.preco ?? null,
        fonteMercado: maisBarato?.concorrente ?? null,
        quantidadeEstoque: p.quantidade,
        estoqueMinimo: ESTOQUE_MINIMO,
        diasSemVenda,
        vendasUltimos30Dias: vendas30,
        indiceTendencia: indice,
        situacao,
      };
    });
  }

  private indiceTendencia(tendencias: TendenciaRow[], categoria: string, marca: string | null): number {
    const daCategoria = tendencias.filter(t => t.categoria.toLowerCase() === categoria.toLowerCase());
    const daMarca = daCategoria.filter(t => t.marca && marca && t.marca.toLowerCase() === marca.toLowerCase());
    const base = daMarca.length ? daMarca : daCategoria.filter(t => !t.marca);
    return base.length ? Math.max(...base.map(t => t.indice_popularidade)) : 0;
  }

  private calcularClientes(t: Tabelas): Cliente[] {
    const hoje = new Date();
    return t.cliente.map(c => {
      const vendas = t.venda.filter(v => v.cliente_id === c.id);
      const ultima = vendas.map(v => v.data_venda).sort().at(-1);
      const dias = ultima ? this.diasEntre(ultima, hoje) : null;
      return {
        id: c.id,
        nome: c.nome,
        iniciais: c.nome.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase(),
        nivel: c.nivel,
        diasUltimaCompra: dias,
        totalGasto: vendas.reduce((s, v) => s + v.total, 0),
        ativo30Dias: dias !== null && dias <= 30,
        sugestaoCompra: this.sugestaoPorNivel(c.nivel),
      };
    });
  }

  private sugestaoPorNivel(nivel: NivelCliente): string {
    switch (nivel) {
      case 'Profissional': return 'instrumentos e pedais de linha premium';
      case 'Intermediário': return 'pedais e encordoamentos de gama média';
      default: return 'kit com afinador, capa e encordoamento';
    }
  }

  // ==========================================
  // AMBIENTE WEB (localStorage simulando as tabelas)
  // ==========================================
  private verificarSeedWeb(): void {
    if (!localStorage.getItem(WEB_STORAGE_KEY)) {
      // remove chaves da versão antiga
      ['tuna_produtos_v9', 'tuna_clientes_v9', 'tuna_sync_status_v9'].forEach(k => localStorage.removeItem(k));
      this.gravarWeb(this.gerarSeed());
    }
  }

  private lerWeb(): Tabelas {
    const bruto = localStorage.getItem(WEB_STORAGE_KEY);
    return bruto ? { ...TABELAS_VAZIAS, ...JSON.parse(bruto) } : structuredClone(TABELAS_VAZIAS);
  }

  private gravarWeb(t: Tabelas): void {
    localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(t));
  }

  private salvarLinhaWeb<K extends NomeTabela>(tabela: K, linha: Omit<Tabelas[K][number], 'id'>, id?: number): void {
    const t = this.lerWeb();
    const lista = t[tabela] as Array<{ id: number }>;
    if (id) {
      const idx = lista.findIndex(r => r.id === id);
      if (idx >= 0) lista[idx] = { ...linha, id } as { id: number };
    } else {
      lista.push({ ...linha, id: this.proximoId(lista) } as { id: number });
    }
    this.gravarWeb(t);
  }

  private proximoId(lista: Array<{ id: number }>): number {
    return lista.reduce((max, r) => Math.max(max, r.id), 0) + 1;
  }

  // ==========================================
  // DADOS DE EXEMPLO (SEED)
  // ==========================================
  private gerarSeed(): Tabelas {
    const d = (dias: number) => this.hojeISO(-dias);

    const produto: ProdutoRow[] = [
      { id: 1, codigo: 'prod-1', nome: 'Violão G. N1', categoria: 'Cordas', marca: 'Yamaha', preco: 1490, quantidade: 4, data_atualizacao: d(30) },
      { id: 2, codigo: 'prod-2', nome: 'Pedal Boss D', categoria: 'Pedais', marca: 'Boss', preco: 570, quantidade: 6, data_atualizacao: d(30) },
      { id: 3, codigo: 'prod-3', nome: 'Cordas Sol', categoria: 'Acessórios', marca: "D'Addario", preco: 112, quantidade: 18, data_atualizacao: d(30) },
      { id: 4, codigo: 'prod-4', nome: 'Teclado Mi2', categoria: 'Teclas', marca: 'Casio', preco: 2180, quantidade: 3, data_atualizacao: d(30) },
      { id: 5, codigo: 'prod-5', nome: 'Encordoamento Elixir p/ Guitarra 0.9', categoria: 'Acessórios', marca: 'Elixir', preco: 135, quantidade: 1, data_atualizacao: d(30) },
      { id: 6, codigo: 'prod-6', nome: 'Piano Yamaha', categoria: 'Teclas', marca: 'Yamaha', preco: 4890, quantidade: 3, data_atualizacao: d(200) },
      { id: 7, codigo: 'prod-7', nome: 'Pedal Distortion Boss GT-1', categoria: 'Pedais', marca: 'Boss', preco: 1650, quantidade: 2, data_atualizacao: d(30) },
      { id: 8, codigo: 'prod-8', nome: 'Bateria MasterDrums TCH-45P', categoria: 'Percussão', marca: 'MasterDrums', preco: 3400, quantidade: 3, data_atualizacao: d(120) },
    ];

    const cliente: ClienteRow[] = [
      { id: 1, nome: 'Mariana Souza', telefone: '(54) 99887-1122', email: 'mariana@email.com', nivel: 'Intermediário', data_atualizacao: d(30) },
      { id: 2, nome: 'Carlos Almeida', telefone: '(54) 99112-3344', email: 'carlos@email.com', nivel: 'Profissional', data_atualizacao: d(30) },
      { id: 3, nome: 'Ana Beatriz', telefone: '(54) 98877-5566', email: 'ana@email.com', nivel: 'Iniciante', data_atualizacao: d(30) },
      { id: 4, nome: 'Jota', telefone: '(54) 98111-2233', email: 'jota@email.com', nivel: 'Profissional', data_atualizacao: d(30) },
      { id: 5, nome: 'Pedro Henrique', telefone: '(54) 99654-7788', email: 'pedro@email.com', nivel: 'Iniciante', data_atualizacao: d(30) },
      { id: 6, nome: 'Luiza Fernandes', telefone: '(54) 99321-4455', email: 'luiza@email.com', nivel: 'Intermediário', data_atualizacao: d(30) },
    ];

    const preco_concorrente: PrecoConcorrenteRow[] = [
      { id: 1, produto_id: 1, concorrente: 'Mercado Livre', preco: 1250, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 2, produto_id: 1, concorrente: 'Amazon', preco: 1320, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 3, produto_id: 2, concorrente: 'Amazon', preco: 500, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 4, produto_id: 2, concorrente: 'Shopee', preco: 529, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 5, produto_id: 3, concorrente: 'Shopee', preco: 100, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 6, produto_id: 4, concorrente: 'Mercado Livre', preco: 2100, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 7, produto_id: 5, concorrente: 'Mercado Livre', preco: 129, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 8, produto_id: 6, concorrente: 'Mercado Livre', preco: 4500, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 9, produto_id: 6, concorrente: 'Amazon', preco: 4650, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 10, produto_id: 7, concorrente: 'Mercado Livre', preco: 1590, fonte: 'Coleta automática', data_coleta: d(1) },
      { id: 11, produto_id: 8, concorrente: 'Amazon', preco: 3250, fonte: 'Coleta automática', data_coleta: d(1) },
    ];

    const tendencia: TendenciaRow[] = [
      { id: 1, categoria: 'Pedais', marca: 'Boss', indice_popularidade: 88, fonte: 'Google Trends', data_coleta: d(2) },
      { id: 2, categoria: 'Acessórios', marca: 'Elixir', indice_popularidade: 82, fonte: 'Mercado Livre - mais vendidos', data_coleta: d(2) },
      { id: 3, categoria: 'Acessórios', marca: "D'Addario", indice_popularidade: 60, fonte: 'Mercado Livre - mais vendidos', data_coleta: d(2) },
      { id: 4, categoria: 'Cordas', marca: 'Yamaha', indice_popularidade: 55, fonte: 'Google Trends', data_coleta: d(2) },
      { id: 5, categoria: 'Cordas', marca: 'Fender', indice_popularidade: 85, fonte: 'Instagram', data_coleta: d(2) },
      { id: 6, categoria: 'Teclas', marca: 'Casio', indice_popularidade: 40, fonte: 'Google Trends', data_coleta: d(2) },
      { id: 7, categoria: 'Teclas', marca: 'Roland', indice_popularidade: 78, fonte: 'Instagram', data_coleta: d(2) },
      { id: 8, categoria: 'Percussão', marca: null, indice_popularidade: 35, fonte: 'Google Trends', data_coleta: d(2) },
    ];

    // [id, cliente, dias atrás, itens: [produto, qtd]]
    const vendasBase: Array<[number, number, number, Array<[number, number]>]> = [
      [1, 1, 12, [[2, 1], [3, 2]]],
      [2, 2, 5, [[7, 1], [5, 2]]],
      [3, 3, 3, [[3, 1], [5, 1]]],
      [4, 4, 7, [[1, 1]]],
      [5, 2, 90, [[8, 1]]],
      [6, 1, 20, [[7, 1]]],
      [7, 5, 15, [[3, 2], [5, 1]]],
      [8, 6, 45, [[4, 1]]],
      [9, 4, 150, [[6, 1]]],
      [10, 3, 25, [[2, 1]]],
    ];
    const precoDe = new Map(produto.map(p => [p.id, p.preco]));
    const venda: VendaRowSeed[] = [];
    const item_venda: ItemVendaRowSeed[] = [];
    let itemId = 1;
    for (const [id, clienteId, dias, itens] of vendasBase) {
      let total = 0;
      for (const [produtoId, qtd] of itens) {
        const precoUnit = precoDe.get(produtoId)!;
        total += precoUnit * qtd;
        item_venda.push({ id: itemId++, venda_id: id, produto_id: produtoId, quantidade: qtd, preco_unitario: precoUnit });
      }
      venda.push({ id, cliente_id: clienteId, data_venda: d(dias), total });
    }

    const sync_log = [
      { id: 1, tipo: TIPO_CARGA_INICIAL, data_sync: this.agoraISO(), status: 'SUCESSO', registros: produto.length + cliente.length },
    ];

    return { produto, preco_concorrente, cliente, tendencia, venda, item_venda, sync_log };
  }

  // ==========================================
  // UTILITÁRIOS DE DATA
  // ==========================================
  /** Data local no formato AAAA-MM-DD (deslocada em dias, se informado) */
  public hojeISO(deslocamentoDias = 0): string {
    const d = new Date();
    d.setDate(d.getDate() + deslocamentoDias);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private agoraISO(): string {
    const d = new Date();
    return `${this.hojeISO()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  private diasEntre(dataISO: string, ate: Date): number {
    const [a, m, d] = dataISO.substring(0, 10).split('-').map(Number);
    const inicio = new Date(a, m - 1, d);
    const fim = new Date(ate.getFullYear(), ate.getMonth(), ate.getDate());
    return Math.max(0, Math.round((fim.getTime() - inicio.getTime()) / 86400000));
  }

  /** "2026-11-30 14:05" -> "30/11, 14:05" */
  private formatarDataHoraCurta(valor: string): string {
    const [data, hora = ''] = valor.split(' ');
    const [, m, d] = data.split('-');
    return hora ? `${d}/${m}, ${hora}` : `${d}/${m}`;
  }

  public formatarData(dataISO: string): string {
    const [a, m, d] = dataISO.substring(0, 10).split('-');
    return `${d}/${m}/${a}`;
  }

  private mensagemErro(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string') return error;
    try { return JSON.stringify(error); } catch { return 'Erro desconhecido'; }
  }
}

type VendaRowSeed = Tabelas['venda'][number];
type ItemVendaRowSeed = Tabelas['item_venda'][number];
