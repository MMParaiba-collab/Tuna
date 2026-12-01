import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSearchbar, IonContent, IonButton, IonIcon, IonFab, IonFabButton, IonModal, IonList, IonItem, IonInput, IonSelect, IonSelectOption,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, trashOutline, pricetagOutline } from 'ionicons/icons';
import { DatabaseService, MARGEM_TOLERADA } from '../../services/database.service';
import { UiService } from '../../services/ui.service';
import { PrecoConcorrenteInput, PrecoConcorrenteRow } from '../../models/tuna.models';

const CONCORRENTES = ['Mercado Livre', 'Amazon', 'Shopee', 'Magazine Luiza', 'Americanas'];

/** CRUD da tabela "preco_concorrente" */
@Component({
  selector: 'app-precos-concorrentes',
  templateUrl: './precos-concorrentes.page.html',
  styleUrls: ['../cadastro.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSearchbar, IonContent, IonButton, IonIcon, IonFab, IonFabButton, IonModal, IonList, IonItem, IonInput, IonSelect, IonSelectOption,
  ],
})
export class PrecosConcorrentesPage {
  private db = inject(DatabaseService);
  private ui = inject(UiService);

  readonly concorrentes = CONCORRENTES;
  readonly produtos = this.db.produtosRows;
  readonly busca = signal('');
  readonly modalAberto = signal(false);
  readonly salvando = signal(false);
  editandoId: number | null = null;
  form: PrecoConcorrenteInput = this.formVazio();

  private readonly produtoPorId = computed(() => new Map(this.db.produtosRows().map(p => [p.id, p])));

  readonly total = computed(() => this.db.precosRows().length);
  readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const mapa = this.produtoPorId();
    return this.db.precosRows()
      .map(pc => {
        const produto = mapa.get(pc.produto_id);
        const diferenca = produto ? Math.round(((produto.preco - pc.preco) / pc.preco) * 100) : null;
        return { ...pc, produtoNome: produto?.nome ?? '(produto removido)', precoLoja: produto?.preco ?? null, diferenca };
      })
      .filter(r => !termo || [r.produtoNome, r.concorrente, r.fonte].some(v => v.toLowerCase().includes(termo)));
  });

  readonly margem = MARGEM_TOLERADA;

  constructor() {
    addIcons({ addOutline, createOutline, trashOutline, pricetagOutline });
  }

  formatarData(iso: string) {
    return this.db.formatarData(iso);
  }

  novo() {
    if (this.db.produtosRows().length === 0) {
      this.ui.aviso('Cadastre um produto antes de registrar preços de concorrentes.', 'erro');
      return;
    }
    this.editandoId = null;
    this.form = this.formVazio();
    this.modalAberto.set(true);
  }

  editar(pc: PrecoConcorrenteRow) {
    this.editandoId = pc.id;
    this.form = { produto_id: pc.produto_id, concorrente: pc.concorrente, preco: pc.preco, fonte: pc.fonte, data_coleta: pc.data_coleta };
    this.modalAberto.set(true);
  }

  fecharModal() {
    this.modalAberto.set(false);
  }

  async salvar() {
    const erro = this.validar();
    if (erro) {
      await this.ui.aviso(erro, 'erro');
      return;
    }
    this.salvando.set(true);
    try {
      await this.db.salvarPrecoConcorrente(
        { ...this.form, produto_id: Number(this.form.produto_id), preco: Number(this.form.preco), data_coleta: this.form.data_coleta.substring(0, 10) },
        this.editandoId ?? undefined
      );
      this.modalAberto.set(false);
      await this.ui.aviso(this.editandoId ? 'Preço atualizado.' : 'Preço registrado.');
    } catch (e) {
      await this.ui.aviso(this.ui.erro(e), 'erro');
    } finally {
      this.salvando.set(false);
    }
  }

  async excluir(pc: { id: number; concorrente: string; produtoNome: string }) {
    if (!(await this.ui.confirmar('Excluir preço', `Deseja excluir o preço do ${pc.concorrente} para "${pc.produtoNome}"?`))) return;
    try {
      await this.db.excluirPrecoConcorrente(pc.id);
      await this.ui.aviso('Preço excluído.');
    } catch (e) {
      await this.ui.aviso(this.ui.erro(e), 'erro');
    }
  }

  private validar(): string | null {
    const f = this.form;
    if (!f.produto_id) return 'Selecione o produto.';
    if (!f.concorrente?.trim()) return 'Informe o concorrente (e-commerce).';
    if (f.preco === null || f.preco === undefined || isNaN(Number(f.preco)) || Number(f.preco) <= 0) return 'Informe um preço maior que zero.';
    if (!f.fonte?.trim()) return 'Informe a fonte da coleta.';
    if (!/^\d{4}-\d{2}-\d{2}/.test(f.data_coleta ?? '')) return 'Informe a data da coleta.';
    return null;
  }

  private formVazio(): PrecoConcorrenteInput {
    return {
      produto_id: null as unknown as number,
      concorrente: '',
      preco: null as unknown as number,
      fonte: 'Coleta manual',
      data_coleta: this.db.hojeISO(),
    };
  }
}
