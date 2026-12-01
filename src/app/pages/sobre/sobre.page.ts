import { Component, computed, inject, signal } from '@angular/core';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { informationCircleOutline, refreshOutline, serverOutline } from 'ionicons/icons';
import { DatabaseService } from '../../services/database.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-sobre',
  templateUrl: './sobre.page.html',
  styleUrls: ['./sobre.page.scss'],
  standalone: true,
  imports: [IonContent, IonIcon, IonSpinner],
})
export class SobrePage {
  private db = inject(DatabaseService);
  private ui = inject(UiService);

  readonly restaurando = signal(false);

  /** Quantidade de registros em cada tabela do banco local */
  readonly tabelas = computed(() => [
    { nome: 'produto', total: this.db.produtosRows().length },
    { nome: 'preco_concorrente', total: this.db.precosRows().length },
    { nome: 'cliente', total: this.db.clientesRows().length },
    { nome: 'sync_log', total: this.db.syncLogs().length },
  ]);

  constructor() {
    addIcons({ informationCircleOutline, refreshOutline, serverOutline });
  }

  async restaurarDados() {
    const ok = await this.ui.confirmar(
      'Restaurar dados de exemplo',
      'Todos os registros atuais (produtos, preços, clientes, vendas e histórico de sincronização) serão apagados e substituídos pelos dados iniciais. Deseja continuar?',
      'Restaurar'
    );
    if (!ok) return;
    this.restaurando.set(true);
    try {
      await this.db.resetarBanco();
      await this.ui.aviso('Dados de exemplo restaurados.');
    } catch (e) {
      await this.ui.aviso(this.ui.erro(e), 'erro');
    } finally {
      this.restaurando.set(false);
    }
  }
}
