# F1 Class • Gestão de equipe

Abra JOGAR.html para jogar offline. Consulte LEIA-ME.txt para controles,
importação das histórias anteriores e estratégias de corrida.

## Desenvolvimento

Use Node.js 22 e npm na pasta do projeto.

- `npm ci` instala as dependências.
- `npm run dev` inicia o servidor local de desenvolvimento.
- `npm test` executa as simulações e os testes de carreira.
- `npm run balance` compara seis cenários de desempenho em 216 GPs.

O comparativo usa as sementes 1, 7 e 42 nas 12 pistas, com os dois pilotos
de maior técnica da equipe e o primeiro carro em ritmo de ataque. O segundo
carro usa pneus duros, sem paradas. Os carros começam cada GP revisados.
Os cenários com carro desenvolvido usam peças e pesquisas predefinidas,
independentemente do orçamento e do tempo de pesquisa. A diferença de
classificação compara o primeiro carro ao melhor rival em segundos.
O valor negativo indica vantagem do jogador. A posição média exclui
abandonos, representados por zero na lista por GP.
- `npm run offline` verifica os tipos, gera dist e recria JOGAR.html.

O código em src/game/state/save.ts migra o formato das carreiras para
a versão 7. O arquivo src/app/Partida.tsx gerencia as histórias locais.
As regras do calendário e das pesquisas ficam em src/game/data/development.ts.
A simulação conjunta e o fechamento de cada GP ficam em src/game/sim/teamRace.ts.

Visual_Pixel.pen contém a arte de referência editável. Os desenhos usados
no jogo ficam em src/art. Os arquivos de planejamento originais e docs
registram etapas anteriores do projeto e podem descrever mecânicas antigas.

A trilha original pode ser recomposta com Node.js e FFmpeg a partir de compose.mjs.

```sh
node compose.mjs > reta.raw
ffmpeg -f s16le -ar 44100 -ac 2 -i reta.raw -b:a 128k -y src/audio/Reta_de_Neon.mp3
npm run offline
```

## Save na nuvem (opcional)

Sem configuração o jogo continua 100% local: carreiras no localStorage e
Exportar/Importar JSON. Para sincronizar entre dispositivos:

1. Crie um projeto em supabase.com e execute `supabase/schema.sql` no SQL Editor.
2. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` (as duas vão para o bundle; a proteção é o RLS do SQL).
3. Reinicie `npm run dev` e abra **Saves • Histórias** para entrar ou criar conta.
   Se o projeto exigir confirmação de e-mail, confirme antes de sincronizar.
4. Rode `npm run offline` se quiser o `JOGAR.html` com a nuvem já configurada.

Cada carreira vira uma linha em `saves` (`story_id`, `raw`, `updated_at`).
A versão local prevalece quando foi alterada desde o último envio; senão a
versão remota mais recente é adotada. **Sincronizar agora** força a
reconciliação, e sair da conta não apaga os saves locais.

Se aparecer `permission denied for table saves`, rode de novo o
`supabase/schema.sql` (ele concede os privilégios da role `authenticated`
e recria as policies).
