import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cloudDownloadOutline, cubeOutline, chevronForwardOutline } from 'ionicons/icons';
import { DatabaseService } from '../../services/database.service';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-estoque',
  templateUrl: './estoque.page.html',
  styleUrls: ['./estoque.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, IonSpinner],
})
export class EstoquePage {
  private db = inject(DatabaseService);
  private ui = inject(UiService);
  private router = inject(Router);

  readonly importando = signal(false);
  readonly ultimaAtualizacao = computed(() => this.db.status().ultimaAtualizacao);
  readonly totalProdutos = computed(() => this.db.produtos().length);

  readonly qtdEmAlta = computed(() => this.db.produtos().filter(p => p.situacao === 'em_alta').length);
  readonly qtdEncalhados = computed(() => this.db.produtos().filter(p => p.situacao === 'encalhado').length);
  readonly qtdSemTendencia = computed(() => this.db.produtos().filter(p => p.situacao === 'sem_tendencia').length);
  readonly qtdParaRepor = computed(() =>
    this.db.produtos().filter(p => p.situacao !== 'encalhado' && p.quantidadeEstoque <= p.estoqueMinimo).length
  );

  readonly graficoDonutStyle = computed(() => {
    const alta = this.qtdEmAlta();
    const semTend = this.qtdSemTendencia();
    const total = alta + semTend + this.qtdEncalhados();
    if (total === 0) return 'conic-gradient(#E4E4E7 0% 100%)';
    const pctAlta = (alta / total) * 100;
    const pctSemTend = pctAlta + (semTend / total) * 100;
    return `conic-gradient(#8B6EFF 0% ${pctAlta}%, #D4D4D8 ${pctAlta}% ${pctSemTend}%, #121117 ${pctSemTend}% 100%)`;
  });

  readonly recomendacoes = computed(() => {
    const lista: string[] = [];
    for (const p of this.db.produtos()) {
      if (p.situacao === 'encalhado') {
        lista.push(`${p.nome}: ${p.diasSemVenda} dias sem venda. Sugestão: promoção ou kit com acessórios.`);
      } else if (p.quantidadeEstoque <= p.estoqueMinimo) {
        lista.push(`Repor ${p.nome} (restam ${p.quantidadeEstoque}; ${p.vendasUltimos30Dias} vendido(s) em 30 dias).`);
      }
    }
    return lista;
  });

  readonly produtosEmAlta = computed(() =>
    this.db.produtos().filter(p => p.situacao === 'em_alta').map(p => `${p.nome} (índice ${p.indiceTendencia})`)
  );

  readonly oportunidades = computed(() =>
    this.db.oportunidades().map(t =>
      `${t.marca ? t.marca + ' · ' : ''}${t.categoria}: índice ${t.indice_popularidade} (${t.fonte}). A loja ainda não tem.`
    )
  );

  constructor() {
    addIcons({ cloudDownloadOutline, cubeOutline, chevronForwardOutline });
  }

  gerenciarProdutos() {
    this.router.navigateByUrl('/tabs/estoque/produtos');
  }

  async sincronizarDados() {
    if (this.importando()) return;
    this.importando.set(true);
    try {
      const r = await this.db.importarEstoque();
      await this.ui.informar(
        'Importação concluída',
        `Arquivo de exportação do sistema da loja processado.\n\n` +
        `• ${r.inseridos} produto(s) incluído(s)\n• ${r.atualizados} produto(s) atualizado(s)\n\n` +
        `Registro gravado na tabela sync_log.`
      );
    } catch (e) {
      await this.ui.aviso(`Falha na importação: ${this.ui.erro(e)} Os dados locais foram preservados.`, 'erro');
    } finally {
      this.importando.set(false);
    }
  }
}
