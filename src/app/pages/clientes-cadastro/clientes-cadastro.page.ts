import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSearchbar, IonContent, IonButton, IonIcon, IonFab, IonFabButton, IonModal, IonList, IonItem, IonInput, IonSelect, IonSelectOption,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, trashOutline, peopleOutline } from 'ionicons/icons';
import { DatabaseService } from '../../services/database.service';
import { UiService } from '../../services/ui.service';
import { ClienteInput, ClienteRow, NIVEIS_CLIENTE } from '../../models/tuna.models';

/** CRUD da tabela "cliente" */
@Component({
  selector: 'app-clientes-cadastro',
  templateUrl: './clientes-cadastro.page.html',
  styleUrls: ['../cadastro.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSearchbar, IonContent, IonButton, IonIcon, IonFab, IonFabButton, IonModal, IonList, IonItem, IonInput, IonSelect, IonSelectOption,
  ],
})
export class ClientesCadastroPage {
  private db = inject(DatabaseService);
  private ui = inject(UiService);

  readonly niveis = NIVEIS_CLIENTE;
  readonly busca = signal('');
  readonly modalAberto = signal(false);
  readonly salvando = signal(false);
  editandoId: number | null = null;
  form: ClienteInput = this.formVazio();

  readonly total = computed(() => this.db.clientesRows().length);
  readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.db.clientesRows().filter(c =>
      !termo || [c.nome, c.telefone ?? '', c.email ?? '', c.nivel].some(v => v.toLowerCase().includes(termo))
    );
  });

  constructor() {
    addIcons({ addOutline, createOutline, trashOutline, peopleOutline });
  }

  novo() {
    this.editandoId = null;
    this.form = this.formVazio();
    this.modalAberto.set(true);
  }

  editar(c: ClienteRow) {
    this.editandoId = c.id;
    this.form = { nome: c.nome, telefone: c.telefone, email: c.email, nivel: c.nivel };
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
      await this.db.salvarCliente({ ...this.form }, this.editandoId ?? undefined);
      this.modalAberto.set(false);
      await this.ui.aviso(this.editandoId ? 'Cliente atualizado.' : 'Cliente cadastrado.');
    } catch (e) {
      await this.ui.aviso(this.ui.erro(e), 'erro');
    } finally {
      this.salvando.set(false);
    }
  }

  async excluir(c: ClienteRow) {
    const { vendas } = this.db.dependenciasCliente(c.id);
    const msg = `Deseja excluir "${c.nome}"?` + (vendas ? ` O histórico de ${vendas} venda(s) desse cliente também será removido.` : '');
    if (!(await this.ui.confirmar('Excluir cliente', msg))) return;
    try {
      await this.db.excluirCliente(c.id);
      await this.ui.aviso('Cliente excluído.');
    } catch (e) {
      await this.ui.aviso(this.ui.erro(e), 'erro');
    }
  }

  private validar(): string | null {
    const f = this.form;
    if (!f.nome?.trim() || f.nome.trim().length < 2) return 'Informe o nome do cliente.';
    const digitos = (f.telefone ?? '').replace(/\D/g, '');
    if (f.telefone?.trim() && (digitos.length < 10 || digitos.length > 11)) return 'Telefone inválido. Use DDD + número, ex.: (54) 99999-1234.';
    if (f.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return 'E-mail inválido.';
    if (!f.nivel) return 'Selecione o nível do cliente.';
    return null;
  }

  private formVazio(): ClienteInput {
    return { nome: '', telefone: '', email: '', nivel: 'Iniciante' };
  }
}
