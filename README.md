# GuruCash - Gestão Financeira Inteligente

Sistema de monitoramento de finanças pessoais integrado com inteligência artificial para análise preditiva de gastos e consultoria automatizada. O projeto utiliza tecnologias de ponta para garantir uma interface responsiva, segura e orientada a dados.

Acesse a aplicação: [https://gurucash.vercel.app](https://gurucash.vercel.app)

## Arquitetura Tecnológica

* **Frontend:** Next.js 14 com App Router e TypeScript.
* **Estilização:** Tailwind CSS com suporte nativo a Temas (Light/Dark Mode).
* **Backend as a Service:** Supabase (PostgreSQL, Auth, Storage).
* **Processamento de IA:** Groq SDK utilizando o modelo Llama 3.3 70B para análise de dados financeiros.
* **Visualização de Dados:** Recharts para processamento dinâmico de gráficos.
* **Deployment:** Vercel com integração contínua (CI/CD) via GitHub.

## Funcionalidades Core

### 1. Inteligência Financeira (Guru IA)
Integração com LLM para interpretação do extrato mensal do usuário. A IA identifica categorias de maior impacto financeiro e sugere estratégias de economia com base no saldo real.

### 2. Gestão de Transações
* Registro detalhado de receitas e despesas.
* Suporte a lançamentos retroativos via seletor de data.
* Lógica de despesas recorrentes para previsibilidade de caixa.
* Filtros dinâmicos por período mensal.

### 3. Analytics e Dashboards
* Dashboard de evolução histórica dos últimos 5 meses.
* Distribuição percentual de gastos por categoria.
* Interface com modo de privacidade para ocultação de valores sensíveis.

### 4. Portabilidade de Dados
* Módulo de exportação de dados em formato CSV para integração com ferramentas externas como Excel ou Google Sheets.

## Configuração do Ambiente de Desenvolvimento

Para executar este projeto localmente, siga os passos abaixo:

1. Clone o repositório:
   ```bash
   git clone [https://github.com/SEU_USUARIO/gurucash.git](https://github.com/SEU_USUARIO/gurucash.git)
#### Instale as dependências:
```Bash
npm install
```

#### Configure as variáveis de ambiente em um arquivo .env.local:
```Snippet de código
NEXT_PUBLIC_SUPABASE_URL=sua_url_aqui
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_aqui
GROQ_API_KEY=sua_chave_ia_aqui
```

#### Execute o ambiente de desenvolvimento:
```Bash
npm run dev
```

### Esquema de Banco de Dados
O banco de dados PostgreSQL no Supabase está estruturado com as seguintes relações:

#### -perfis: Gerencia metadados do usuário (username único, avatar).

#### -categorias: Tabela de domínio para classificação de tipos de transação.

#### -transacoes: Tabela principal de registros financeiros com chaves estrangeiras para categorias e usuários.

## Autor

João Vitor Ribeiro - Desenvolvedor Full Stack

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](www.linkedin.com/in/joão-vitor-ribeiro-762168355) | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Joao-Vitor06)
