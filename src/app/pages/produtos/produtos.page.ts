import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSearchbar, IonContent, IonButton, IonIcon, IonFab, IonFabButton, IonModal, IonList, IonItem, IonInput, IonSelect, IonSelectOption,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, trashOutline, cubeOutline } from 'ionicons/icons';
import { DatabaseService } from '../../services/database.service';
import { UiService } from '../../services/ui.service';
import { ProdutoInput, ProdutoRow } from '../../models/tuna.models';

const CATEGORIAS = ['Cordas', 'Pedais', 'Teclas', 'Percussão', 'Acessórios', 'Sopro', 'Áudio'];

/** CRUD da tabela "produto" */
@Component({
  selector: 'app-produtos',
  templateUrl: './produtos.page.html',
  styleUrls: ['../cadastro.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSearchbar, IonContent, IonButton, IonIcon, IonFab, IonFabButton, IonModal, IonList, IonItem, IonInput, IonSelect, IonSelectOption,
  ],
})
export class ProdutosPage {
  private db = inject(DatabaseService);
  private ui = inject(UiService);

  readonly categorias = CATEGORIAS;
  readonly busca = signal('');
  readonly modalAberto = signal(false);
  readonly salvando = signal(false);
  editandoId: number | null = null;
  form: ProdutoInput = this.formVazio();

  readonly total = computed(() => this.db.produtosRows().length);
  readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.db.produtosRows().filter(p =>
      !termo || [p.nome, p.codigo, p.categoria, p.marca ?? ''].some(v => v.toLowerCase().includes(termo))
    );
  });

  constructor() {
    addIcons({ addOutline, createOutline, trashOutline, cubeOutline });
  }

  novo() {
    this.editandoId = null;
    this.form = this.formVazio();
    this.modalAberto.set(true);
  }

  editar(p: ProdutoRow) {
    this.editandoId = p.id;
    this.form = { codigo: p.codigo, nome: p.nome, categoria: p.categoria, marca: p.marca, preco: p.preco, quantidade: p.quantidade };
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
      await this.db.salvarProduto(
        { ...this.form, nome: this.form.nome.trim(), preco: Number(this.form.preco), quantidade: Number(this.form.quantidade) },
        this.editandoId ?? undefined
      );
      this.modalAberto.set(false);
      await this.ui.aviso(this.editandoId ? 'Produto atualizado.' : 'Produto cadastrado.');
    } catch (e) {
      await this.ui.aviso(this.ui.erro(e), 'erro');
    } finally {
      this.salvando.set(false);
    }
  }

  async excluir(p: ProdutoRow) {
    const dep = this.db.dependenciasProduto(p.id);
    const extras = [
      dep.precos ? `${dep.precos} preço(s) de concorrentes` : '',
      dep.itensVenda ? `${dep.itensVenda} item(ns) de venda` : '',
    ].filter(Boolean).join(' e ');
    const msg = `Deseja excluir "${p.nome}"?` + (extras ? ` Também serão removidos ${extras} ligados a ele.` : '');
    if (!(await this.ui.confirmar('Excluir produto', msg))) return;
    try {
      await this.db.excluirProduto(p.id);
      await this.ui.aviso('Produto excluído.');
    } catch (e) {
      await this.ui.aviso(this.ui.erro(e), 'erro');
    }
  }

  private validar(): string | null {
    const f = this.form;
    if (!f.codigo?.trim()) return 'Informe o código do produto.';
    if (!f.nome?.trim()) return 'Informe o nome do produto.';
    if (!f.categoria) return 'Selecione a categoria.';
    if (f.preco === null || f.preco === undefined || isNaN(Number(f.preco)) || Number(f.preco) <= 0) return 'Informe um preço maior que zero.';
    if (f.quantidade === null || f.quantidade === undefined || !Number.isInteger(Number(f.quantidade)) || Number(f.quantidade) < 0) {
      return 'A quantidade deve ser um número inteiro maior ou igual a zero.';
    }
    return null;
  }

  private formVazio(): ProdutoInput {
    const proximo = this.db.produtosRows().reduce((max, p) => {
      const n = Number(p.codigo.replace(/\D/g, ''));
      return isNaN(n) ? max : Math.max(max, n);
    }, 0) + 1;
    return { codigo: `prod-${proximo}`, nome: '', categoria: '', marca: '', preco: null as unknown as number, quantidade: 0 };
  }
}
