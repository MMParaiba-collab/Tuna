import { Injectable, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';

/** Mensagens e confirmações padronizadas (substitui o alert() nativo do navegador) */
@Injectable({ providedIn: 'root' })
export class UiService {
  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);

  async aviso(mensagem: string, tipo: 'sucesso' | 'erro' | 'info' = 'sucesso'): Promise<void> {
    const cores = { sucesso: 'success', erro: 'danger', info: 'dark' } as const;
    const toast = await this.toastCtrl.create({
      message: mensagem,
      duration: tipo === 'erro' ? 3500 : 2500,
      position: 'top',
      color: cores[tipo],
      buttons: [{ text: 'OK', role: 'cancel' }],
    });
    await toast.present();
  }

  async confirmar(titulo: string, mensagem: string, textoConfirmar = 'Excluir'): Promise<boolean> {
    const alert = await this.alertCtrl.create({
      header: titulo,
      message: mensagem,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: textoConfirmar, role: 'confirm', cssClass: 'alert-btn-perigo' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  async informar(titulo: string, mensagem: string): Promise<void> {
    const alert = await this.alertCtrl.create({ header: titulo, message: mensagem, buttons: ['OK'] });
    await alert.present();
  }

  erro(e: unknown): string {
    return e instanceof Error ? e.message : 'Não foi possível concluir a operação.';
  }
}
