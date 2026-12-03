# ⚙️ Tocaí — Backend API

> **API REST oficial do aplicativo Tocaí — A música do bar, na palma da mão.**

## 📋 Sobre o Servidor

Este repositório contém o servidor backend responsável por toda a regra de negócio, persistência de dados e comunicação do aplicativo **Tocaí**. Desenvolvido para conectar clientes, músicos e estabelecimentos em tempo real durante apresentações ao vivo, o servidor gerencia desde a autenticação dos usuários até a dinâmica da fila de pedidos musicais e o sistema de *hypes*.

O consumo desta API é feito diretamente pelo aplicativo mobile (Android Nativo), garantindo que as interações do público e o controle dos shows pelo estabelecimento e pelo artista ocorram de forma sincronizada, segura e organizada.

## 🛠️ Tecnologias Utilizadas

* **[NestJS](https://nestjs.com/):** Framework Node.js progressivo utilizado para construir uma arquitetura modular, escalável e de fácil manutenção.
* **TypeScript:** Linguagem base para maior segurança de tipagem e produtividade no desenvolvimento.
* **Autenticação via Token:** Controle de acesso e sessões para os diferentes perfis do sistema (Cliente, Músico e Estabelecimento).
* **Integração Externa:** Suporte ao fluxo de busca musical integrada com a API do **Deezer**.

## 🎯 Principais Responsabilidades

* **Gestão de Perfis e Acesso:** Autenticação, cadastro e manutenção de contas de clientes, artistas e donos de estabelecimentos (incluindo suporte a acesso como convidado).
* **Controle de Apresentações:** Gerenciamento do ciclo de vida dos shows (agendamento, início e encerramento), além das regras de negócio como *Modo Livre*, *Modo Repertório* e validação de presença via código.
* **Orquestração da Fila e Hypes:** Processamento de solicitações de músicas, contagem e limitação de *hypes* por usuário, prevenção de pedidos duplicados e atualização do status das músicas atendidas ou recusadas pelo músico.
* **Gestão de Repertório:** Armazenamento e organização das listas de músicas disponíveis por artista.

## 🚀 Como Executar o Projeto

### Pré-requisitos

* [Node.js](https://nodejs.org/) (versão LTS recomendada)
* Gerenciador de pacotes (`npm` ou `yarn`)
* Banco de dados configurado conforme as variáveis de ambiente do projeto

### Instalação e Execução

1. **Clone o repositório:**
   ```bash
   git clone <url-do-repositorio-servidor>
   cd <pasta-do-projeto>
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente:**
   Crie um arquivo `.env` na raiz do projeto com base no arquivo de exemplo (`.env.example`), preenchendo as credenciais do banco de dados e chaves de autenticação.

4. **Inicie o servidor:**
   ```bash
   # Modo de desenvolvimento
   npm run start:dev

   # Modo de produção
   npm run build
   npm run start:prod
   ```

## 📄 Licença

Este projeto faz parte do ecossistema **Tocaí** e encontra-se em desenvolvimento ativo.