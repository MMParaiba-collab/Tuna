import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  notificationsOutline,
  alertCircleOutline,
  peopleOutline,
  arrowForwardOutline,
} from 'ionicons/icons';
import { DatabaseService, MARGEM_TOLERADA } from '../../services/database.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon],
})
export class HomePage {
  private router = inject(Router);
  private db = inject(DatabaseService);
  private ui = inject(UiService);

  readonly dataAtual = signal('');
  readonly saudacao = signal('');

  readonly ultimaAtualizacao = computed(() => this.db.status().ultimaAtualizacao);
  readonly erroBanco = this.db.erroInicializacao;

  private readonly produtos = this.db.produtos;
  private readonly comparados = computed(() =>
    this.produtos()
      .filter(p => p.precoMercado)
      .map(p => ({ ...p, diff: ((p.precoLoja - p.precoMercado!) / p.precoMercado!) * 100 }))
  );

  readonly qtdEncalhados = computed(() => this.produtos().filter(p => p.situacao === 'encalhado').length);
  readonly qtdEmAlta = computed(() => this.produtos().filter(p => p.situacao === 'em_alta').length);
  readonly qtdParaRepor = computed(() =>
    this.produtos().filter(p => p.situacao !== 'encalhado' && p.quantidadeEstoque <= p.estoqueMinimo).length
  );
  readonly qtdForaDaMargem = computed(() => this.comparados().filter(p => Math.abs(p.diff) > MARGEM_TOLERADA).length);
  readonly diferencaMediaMercado = computed(() => {
    const lista = this.comparados();
    return lista.length ? Math.round(lista.reduce((s, p) => s + p.diff, 0) / lista.length) : 0;
  });

  readonly totalClientes = computed(() => this.db.clientes().length);
  readonly nivelPredominante = computed(() => {
    const contagem: Record<string, number> = {};
    this.db.clientes().forEach(c => (contagem[c.nivel] = (contagem[c.nivel] || 0) + 1));
    const niveis = Object.keys(contagem);
    return niveis.length ? niveis.reduce((a, b) => (contagem[a] >= contagem[b] ? a : b)) : '—';
  });

  /** Alertas exibidos no sino */
  readonly alertas = computed(() => {
    const lista: string[] = [];
    this.produtos()
      .filter(p => p.situacao !== 'encalhado' && p.quantidadeEstoque <= p.estoqueMinimo)
      .forEach(p => lista.push(`Repor: ${p.nome} (restam ${p.quantidadeEstoque})`));
    this.produtos()
      .filter(p => p.situacao === 'encalhado')
      .forEach(p => lista.push(`Encalhado: ${p.nome} (${p.diasSemVenda} dias sem venda)`));
    this.comparados()
      .filter(p => Math.abs(p.diff) > MARGEM_TOLERADA)
      .forEach(p => lista.push(`Preço: ${p.nome} está ${p.diff > 0 ? '+' : ''}${Math.round(p.diff)}% vs. ${p.fonteMercado}`));
    return lista;
  });

  constructor() {
    addIcons({ notificationsOutline, alertCircleOutline, peopleOutline, arrowForwardOutline });
    this.definirCabecalhoTemporal();
  }

  ionViewWillEnter() {
    this.definirCabecalhoTemporal();
  }

  async abrirAlertas() {
    const lista = this.alertas();
    await this.ui.informar(
      `Alertas (${lista.length})`,
      lista.length ? lista.map(a => `• ${a}`).join('\n') : 'Nenhum alerta no momento. Seu negócio está afinado!'
    );
  }

  private definirCabecalhoTemporal(): void {
    const agora = new Date();
    const hora = agora.getHours();
    this.saudacao.set(hora < 12 ? 'Bom dia!' : hora < 18 ? 'Boa tarde!' : 'Boa noite!');
    this.dataAtual.set(
      agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).toUpperCase()
    );
  }

  irPara(rota: string) {
    this.router.navigateByUrl(`/tabs/${rota}`);
  }
}
