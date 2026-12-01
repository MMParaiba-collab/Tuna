import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { pricetagOutline, pricetagsOutline, chevronForwardOutline } from 'ionicons/icons';
import { DatabaseService, MARGEM_TOLERADA } from '../../services/database.service';
import { Produto } from '../../models/tuna.models';

type ProdutoComparado = Produto & { precoMercado: number; diferenca: number };

@Component({
  selector: 'app-preco',
  templateUrl: './preco.page.html',
  styleUrls: ['./preco.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon],
})
export class PrecoPage {
  private db = inject(DatabaseService);
  private router = inject(Router);

  MathAbs = Math.abs;
  MathMin = Math.min;
  readonly MARGEM_TOLERADA = MARGEM_TOLERADA;

  readonly ultimaAtualizacao = computed(() => this.db.status().ultimaAtualizacao);
  readonly totalPrecos = computed(() => this.db.precosRows().length);

  /** Produtos que têm ao menos um preço de concorrente registrado */
  readonly produtos = computed<ProdutoComparado[]>(() =>
    this.db.produtos()
      .filter((p): p is Produto & { precoMercado: number } => p.precoMercado !== null && p.precoMercado > 0)
      .map(p => ({ ...p, diferenca: this.calcularDiferencaPercentual(p.precoLoja, p.precoMercado) }))
  );

  readonly semComparacao = computed(() => this.db.produtos().length - this.produtos().length);
  readonly totalForaMargem = computed(() => this.produtosForaDaMargem().length);
  readonly totalDentroMargem = computed(() => this.produtos().length - this.totalForaMargem());
  readonly diferencaMedia = computed(() => {
    const lista = this.produtos();
    return lista.length ? Math.round(lista.reduce((s, p) => s + p.diferenca, 0) / lista.length) : 0;
  });

  readonly produtosForaDaMargem = computed(() =>
    this.produtos().filter(p => Math.abs(p.diferenca) > MARGEM_TOLERADA)
  );

  constructor() {
    addIcons({ pricetagOutline, pricetagsOutline, chevronForwardOutline });
  }

  gerenciarPrecos() {
    this.router.navigateByUrl('/tabs/preco/concorrentes');
  }

  calcularDiferencaPercentual(precoLoja: number, precoMercado: number): number {
    if (!precoMercado) return 0;
    return Math.round(((precoLoja - precoMercado) / precoMercado) * 100);
  }
}
