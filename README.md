# fincontrol
Sistema web de gestão financeira pessoal com controle de receitas, despesas, dívidas, metas financeiras e gráficos. Desenvolvido com HTML, CSS e JavaScript.


## FinControl INFINITY 8.0.0 - Stable Edition

Aplicativo web de gestao financeira pessoal, desenvolvido com HTML, CSS, JavaScript e Supabase. A versao estavel consolida a RC3, sem migracao de banco ou novas funcionalidades.

### Recursos

- Receitas, despesas, dividas, metas, viagens e planejamento financeiro.
- Cartoes de credito, assinaturas, calendario e relatorios.
- Financas compartilhadas, notificacoes e personalizacao visual.
- Autenticacao, sincronizacao em nuvem e instalacao como aplicativo web (PWA), conforme configuracao do ambiente.

### Uso e manutencao

- Acesse a implantacao existente pelo navegador e entre com sua conta.
- Exporte backups pelo aplicativo e mantenha-os em local seguro. Nao publique dados pessoais, backups financeiros ou credenciais privadas no repositorio.
- Para manutencao, preserve a configuracao existente do Supabase e os arquivos de producao. A versao 8.0.0 nao exige SQL novo.
- A validacao funcional da RC3 foi informada pelo responsavel pelo projeto. Depois da implantacao, confira a tela Atualizacoes e o login.

### 8.0.1 — Hotfix de assinaturas

- Excluir remove a regra recorrente e as previsões sem apagar os pagamentos registrados.
- Assinaturas não geram pendências automaticamente para meses anteriores ao atual; pagamentos já registrados permanecem. Para valores antigos realmente devidos, cadastre uma dívida ou despesa. Contas fixas e outras dívidas mantêm sua lógica de vencimento.
- A versão altera somente o frontend, sem migração SQL. Atualize os dispositivos. Lembretes push já enviados ou agendados no servidor não são alterados pelo frontend.

### 8.0.2 — Revisão de confiabilidade

- Pendências de assinaturas são acompanhadas a partir de dezembro de 2026 para regras antigas e do mês de cadastro para novas regras (`track802`). O início contratual continua definindo o ciclo anual. A conversão em conta fixa preserva o início de acompanhamento. Pendências anteriores reais precisam ser registradas manualmente. Regras fixas sem essa informação mantêm a lógica anterior.
- O indicador de contas e parcelas quitadas usa a data do pagamento real e mantém pagamentos de regras excluídas. Não altera o saldo nem cria lançamentos.
- Importação CSV/OFX aceita valores decimais com até duas casas, com sinal opcional e formato brasileiro válido. Rejeita notação científica, agrupamentos inválidos e formatos ambíguos. A prévia é invalidada se uma duplicidade aparecer antes de confirmar. Leituras antigas não substituem prévias mais recentes.
- Alertas usam um conjunto de pagamentos registrados, contam todas as ocorrências e mantêm apenas uma prévia limitada em memória. O histórico de assinaturas é indexado por regra durante a renderização.
- Sem SQL novo nesta entrega. O campo opcional `track802` faz parte do JSON salvo pela aplicação. Verifique se o servidor preserva o campo e se dispositivos antigos não sobrescrevem a versão atual. Lembretes push do servidor não foram modificados.

#### Testes locais e liberação pública

Testado em Chromium com sessão e persistência simuladas: cenário de 44 alertas, exclusão e rollback, recorrência mensal e anual, virada do mês, conversão, indicador de pagamentos, 12 formatos monetários, 875 alertas com prévia de 200. A sintaxe JS foi verificada.

Antes de divulgar, faça backup e publique os cinco arquivos. Teste com duas contas distintas e dados fictícios: isolamento RLS e RPCs, administração, comprovantes privados, grupos e convites, login/recuperação, sincronização concorrente, persistência de `track802`, e notificações push reais. O pacote não contém a configuração completa do Supabase e não certifica essas permissões nem a conformidade legal. Não compartilhe chaves privadas ou dados financeiros.
