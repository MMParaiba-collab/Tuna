import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'home',
        loadComponent: () => import('../pages/home/home.page').then(m => m.HomePage)
      },
      {
        path: 'estoque',
        loadComponent: () => import('../pages/estoque/estoque.page').then(m => m.EstoquePage)
      },
      {
        path: 'estoque/produtos',
        loadComponent: () => import('../pages/produtos/produtos.page').then(m => m.ProdutosPage)
      },
      {
        path: 'preco',
        loadComponent: () => import('../pages/preco/preco.page').then(m => m.PrecoPage)
      },
      {
        path: 'preco/concorrentes',
        loadComponent: () => import('../pages/precos-concorrentes/precos-concorrentes.page').then(m => m.PrecosConcorrentesPage)
      },
      {
        path: 'cliente',
        loadComponent: () => import('../pages/cliente/cliente.page').then(m => m.ClientePage)
      },
      {
        path: 'cliente/cadastro',
        loadComponent: () => import('../pages/clientes-cadastro/clientes-cadastro.page').then(m => m.ClientesCadastroPage)
      },
      {
        path: 'sobre',
        loadComponent: () => import('../pages/sobre/sobre.page').then(m => m.SobrePage)
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: '',
    redirectTo: 'splash',
    pathMatch: 'full'
  },
  {
    path: 'splash',
    loadComponent: () => import('../pages/splash/splash.page').then(m => m.SplashPage)
  }
];