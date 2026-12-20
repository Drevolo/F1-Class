# F1 Class • Gestão de equipe

Abra JOGAR.html para jogar offline. Consulte LEIA-ME.txt para controles,
importação das histórias anteriores e estratégias de corrida.

## Desenvolvimento

Use Node.js 22 e npm na pasta do projeto.

- `npm ci` instala as dependências.
- `npm run dev` inicia o servidor local de desenvolvimento.
- `npm test` executa as simulações e os testes de carreira.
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
