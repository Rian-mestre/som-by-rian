# Som by Rian

Calculadora de caixas acústicas e os projetos de som que eu desenho para construir em casa: racks, subs, torres e caixas de ambiência.

**Site:** https://rian-mestre.github.io/som-by-rian/

![Página inicial do Som by Rian](docs/inicio.png)

## Calculadora de caixas

Com os parâmetros Thiele-Small do falante (Fs, Qts, Vas e, se tiver, Qes), a calculadora dimensiona uma caixa **selada** ou **dutada** e mostra:

- volume líquido, sintonia, Qtc e frequência de corte em −3 dB (F3);
- comprimento do duto, redondo ou em fenda, com um ou mais dutos;
- curva de resposta de 10 a 300 Hz comparando a caixa escolhida com o outro tipo, com cursor, navegação pelo teclado e versão em tabela;
- medidas externas, desenho de frente e de lado e a lista de cortes do MDF, com a área total e quanto da chapa de 2,75 × 1,85 m isso usa;
- avisos quando algo não fecha: Qtc impossível para o falante, pico na resposta, duto que não cabe reto, frente estreita para o falante.

![Calculadora com a curva de resposta](docs/calculadora.png)

![Desenho da caixa e lista de cortes](docs/cortes.png)

### Como as contas são feitas

| Parte | Fórmula |
| --- | --- |
| Caixa selada | Vb = Vas ÷ ((Qtc ÷ Qts)² − 1), Fc = Fs × Qtc ÷ Qts, resposta de passa-altas de 2ª ordem |
| Caixa dutada | alinhamento sugerido de D. B. Keele (Vb = 15 × Vas × Qts^2,87, Fb = 0,42 × Fs × Qts^−0,9) e resposta pelo modelo de 4ª ordem de Thiele e Small, com perdas QL = 7 |
| F3 | procurado na própria curva, para valer também com volume e sintonia escolhidos à mão |
| Duto | ressonador de Helmholtz com o som a 344 m/s, menos a correção de ponta de 0,732 × o diâmetro equivalente |
| EBP | Fs ÷ Qes: abaixo de ~50 o falante combina com selada, acima de ~90 com dutada |
| Cortes | tampo e fundo cobrem tudo, laterais entre eles, frente e traseira entre as laterais (a mesma montagem dos blueprints) |

As fórmulas têm testes (`src/lib/*.test.ts`), incluindo casos conferidos com os meus blueprints: para o Sub 12" do Rack 1.0 (53 L, 34,5 Hz, fenda de 32 × 2 cm) a calculadora dá um duto de 23,8 cm, e o projeto usou 23 cm.

Os resultados são um ponto de partida. Antes de cortar o MDF, confira os parâmetros do falante (fichas de loja às vezes trazem números trocados) e, se puder, simule também no WinISD.

## Projetos

112 folhas de 6 projetos, cada um com visual, blueprint, plano de corte, manual de montagem e lista de compras:

| Projeto | O que é |
| --- | --- |
| Rack 1.0 | o som principal, em volta do conjunto Gradiente DS-40: rack console, subs de 12", torres de 3 vias, cunhas Hafler e painéis acústicos |
| Rack 3.0 | mesinha modular para o system Sony do quarto, com caixas novas e subs de 12" |
| Rian by Mini | boombox estéreo com bateria e falantes de 5" |
| Mini 2.0 | par de caixas bob prontas adaptadas para ficarem ativas e sem fio |
| Sub automotivo | caixa dutada e bandpass para dois Pioneer TS-W312S4 |
| Rack 2.0 | plano para um estúdio novo, com 8 vias ativas e DSP |

![Página de um projeto](docs/projeto.png)

## Rodando no computador

Precisa do Node 20.19 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173/som-by-rian/
npm test         # testes das fórmulas
npm run build    # gera o site em dist/
```

## Tecnologias

React 19, TypeScript e Vite, com testes no Vitest. O gráfico de resposta e o desenho da caixa são SVG feitos à mão, sem biblioteca de gráficos. A cada push na `main`, o GitHub Actions roda os testes, gera o site e publica no GitHub Pages.

```
src/lib/acoustics.ts   fórmulas Thiele-Small, curvas de resposta e duto
src/lib/box.ts         medidas da caixa e lista de cortes
src/lib/design.ts      junta tudo a partir do que é preenchido na tela
src/components/        gráfico de resposta, desenho da caixa, mostrador VU, folha ampliada
src/pages/             início, calculadora, projetos
src/data/projects.ts   projetos e grupos de folhas
public/projetos/       as folhas dos projetos em WebP
```

Os desenhos dos projetos são de Rian Rosa Miranda.
