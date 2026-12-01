import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { peopleOutline, bulbOutline, personAddOutline, chevronForwardOutline } from 'ionicons/icons';
import { DatabaseService } from '../../services/database.service';
import { NivelCliente } from '../../models/tuna.models';

@Component({
  selector: 'app-cliente',
  templateUrl: './cliente.page.html',
  styleUrls: ['./cliente.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon],
})
export class ClientePage {
  private db = inject(DatabaseService);
  private router = inject(Router);

  readonly ultimaAtualizacao = computed(() => this.db.status().ultimaAtualizacao);
  readonly listaClientes = this.db.clientes;

  readonly qtdIniciantes = computed(() => this.contar('Iniciante'));
  readonly qtdIntermediarios = computed(() => this.contar('Intermediário'));
  readonly qtdProfissionais = computed(() => this.contar('Profissional'));

  readonly ativosIniciantes = computed(() => this.contar('Iniciante', true));
  readonly ativosIntermediarios = computed(() => this.contar('Intermediário', true));
  readonly ativosProfissionais = computed(() => this.contar('Profissional', true));

  /** Escala do gráfico: múltiplo de 4 acima do maior valor (deixa espaço para o rótulo da barra) */
  readonly escalaMax = computed(() => {
    const maior = Math.max(this.qtdIniciantes(), this.qtdIntermediarios(), this.qtdProfissionais());
    return Math.max(4, Math.ceil((maior + 1) / 4) * 4);
  });
  readonly marcasEscala = computed(() => {
    const max = this.escalaMax();
    return [max, (max * 3) / 4, max / 2, max / 4, 0];
  });

  constructor() {
    addIcons({ peopleOutline, bulbOutline, personAddOutline, chevronForwardOutline });
  }

  gerenciarClientes() {
    this.router.navigateByUrl('/tabs/cliente/cadastro');
  }

  /** Altura da barra em % */
  altura(valor: number): number {
    return (valor / this.escalaMax()) * 100;
  }

  /** Coordenada Y (0–120 no SVG) da linha de clientes ativos */
  yAtivos(valor: number): number {
    return 120 - (valor / this.escalaMax()) * 120;
  }

  private contar(nivel: NivelCliente, somenteAtivos = false): number {
    return this.db.clientes().filter(c => c.nivel === nivel && (!somenteAtivos || c.ativo30Dias)).length;
  }
}
