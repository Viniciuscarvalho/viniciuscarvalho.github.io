---
layout: post
title: "System Design por trás de um app que organiza seu apê com IA"
date: 2026-12-14
categories:
  - architecture
  - ai
  - ios
  - android
  - system-design
tags:
  - system-design
  - architecture
  - ai
  - local-first
  - ios
  - android
  - llm
  - product-engineering
lang: pt
alternate: /en/architecture/ai/ios/android/system-design/2026/12/14/system-design-behind-ape-em-dia.html
---

Este ano eu construí o [Apê em Dia](https://apeemdia.com.br): um app para quem está comprando ou reformando um apartamento e precisa organizar contratos, boletos, orçamentos e fornecedores sem se perder em dez conversas de WhatsApp.

Aqui eu **não** vou mostrar o "como" (código, ferramentas, números). Vou mostrar o **"por quê"**: as decisões de System Design que seguram o app em pé. Foi onde mais aprendi neste projeto, e a ideia é que dê para aproveitar em qualquer produto, não só neste.

## Começando pelos requisitos, não pela tecnologia

Antes de desenhar qualquer caixinha, escrevi o que o produto **não podia** falhar em fazer:

- A pessoa registra algo em poucos toques, sem pensar em formulário.
- Funciona mesmo com sinal ruim. Quem já visitou uma obra sabe que o 4G some justo na hora que você precisa do boleto.
- A IA ajuda, mas o custo dela tem que ser previsível.
- Dado pessoal é tratado com respeito desde o primeiro dia.
- iOS e Android com cara de iOS e Android.

Cada decisão abaixo nasce de uma dessas linhas.

## Visão geral

```
 ┌────────────────────── Aparelho ──────────────────────┐
 │   App iOS (UI nativa)      App Android (UI nativa)   │
 │            └──────── domínio compartilhado ───────┘  │
 │                  dados locais primeiro               │
 └───────────────────────────┬──────────────────────────┘
                             │  identidade assinada
                    ┌────────▼────────┐
                    │ Backend na borda │   fino, sem estado
                    └───┬──────────┬───┘
                        │          │
              ┌─────────▼───┐  ┌───▼──────────────┐
              │ Serviço de  │  │ Identidade e     │
              │ IA (gateway)│  │ direito de acesso│
              └─────────────┘  └──────────────────┘
```

Simples de propósito. Vamos por partes.

## 1. Dois apps nativos, uma regra de negócio só

Eu queria a experiência de cada plataforma: gestos, tipografia e navegação que a pessoa já conhece. Então a **interface é nativa** nas duas.

Mas regra de negócio duplicada é bug esperando para acontecer. Por isso a lógica que não depende de tela fica num **domínio compartilhado**, e cada plataforma só "desenha" em cima dele.

O ganho não é só menos código. É que uma mudança de regra acontece num lugar e chega nos dois apps igual. Quem já corrigiu o mesmo bug duas vezes, em linguagens diferentes, entende.

## 2. Local-first: o dado nasce no aparelho

Em vez de "salvar na nuvem e baixar de volta", o fluxo é o contrário: o registro **nasce no aparelho** e a nuvem entra só no que realmente precisa dela.

Isso resolve três coisas de uma vez:

- **Velocidade:** a tela responde na hora, sem esperar rede.
- **Confiabilidade:** sem sinal, o app continua útil.
- **Privacidade e custo:** menos dado trafegando e menos dado guardado fora do aparelho.

O preço é que o design precisa ser honesto sobre o que acontece quando duas realidades divergem. Vale a pena.

## 3. Backend fino, na borda

O backend é **pequeno e sem estado** e roda perto de quem usa. Ele não guarda sessão, não "lembra" de quem chamou: a identidade chega assinada em cada requisição e é validada ali mesmo.

Na prática isso significa:

- escala sem eu precisar pensar em servidor;
- cada chamada se explica sozinha, o que facilita testar e depurar;
- o backend faz **poucas coisas bem feitas**, em vez de virar o lugar onde tudo vai parar.

Uma regra que me ajudou: se uma responsabilidade pode viver no aparelho, ela vive no aparelho.

## 4. IA com rédea curta

Aqui está a parte que mais gente pergunta. A pessoa escreve, fala ou envia um documento, e o app organiza. O que muda tudo é **o caminho que o dado percorre**:

```
 entrada ──► tenta resolver sem IA ──► resolveu? ──► revisão ──► salva
                      │ não
                      ▼
               gateway de IA ──► resposta estruturada ──► validação
                                                              │
                                              (inválida? volta com segurança)
                                                              ▼
                                                      revisão ──► salva
```

Três princípios sustentam isso:

1. **IA é o último recurso, não o primeiro.** Se uma regra simples resolve, a IA nem é chamada. É mais rápido, mais barato e mais previsível.
2. **A IA nunca escreve direto no dado.** A resposta precisa vir em formato estruturado e passar por validação. Se não passar, o app trata como falha e não como verdade.
3. **A pessoa sempre confirma.** Entre "a IA entendeu" e "salvou" existe uma tela de revisão. Modelo erra; o produto não pode depender de ele acertar sempre.

## 5. Custo é requisito de arquitetura

Em produto com IA, custo não é detalhe financeiro que se resolve depois. **É requisito**, tão importante quanto latência.

Então o serviço de IA tem uma camada de proteção própria: orçamentos por conta e globais, limites de entrada, repetições que não cobram duas vezes e, principalmente, **degradação graciosa**. Quando a IA não está disponível por qualquer motivo, a pessoa não vê um erro técnico: ela segue o caminho manual e nada se perde.

O critério que uso: o app nunca deve deixar a pessoa na mão por causa de um limite que é problema meu, não dela.

## 6. Pagar e ter acesso não acontecem ao mesmo tempo

Esse foi um dos aprendizados mais bonitos de sistemas distribuídos aplicados num app pequeno.

A compra acontece num lugar. O direito de acesso é conferido em outro. Entre os dois existe um intervalo, e **o intervalo existe sempre**. É consistência eventual na vida real.

A decisão de design foi assumir isso em vez de fingir que não existe: o app sabe esperar, mostra um estado claro enquanto confirma e tenta de novo de forma educada. Quem pagou nunca fica com cara de "e agora?".

## 7. Operar sem medo

Código bom que não dá para controlar em produção é código assustador. Duas peças me deixam dormir melhor:

- **Flags remotas.** Dá para ligar, desligar ou ajustar comportamento sem publicar nova versão, inclusive como botão de emergência.
- **Observabilidade sem dado pessoal.** Eu preciso saber se o app quebrou, onde as pessoas travam e quanto a IA custa. Não preciso saber o que está escrito nos contratos delas. Os eventos são desenhados desde o início para medir comportamento, não conteúdo.

## O que levo disso

- **Comece pelos requisitos que não podem falhar.** A arquitetura é consequência.
- **Fronteiras claras ganham de ferramentas bonitas.** Tudo que é externo fica atrás de uma interface, então troco a peça sem reescrever o resto.
- **Simples primeiro, IA depois.** O melhor uso de IA que fiz foi saber quando não chamá-la.
- **Decidir o que não fazer** é metade do design.

Se você está montando algo parecido, ou quer conversar sobre trade-offs de arquitetura em produto com IA, me chama. E se quiser ver o resultado na mão, o app está em [apeemdia.com.br](https://apeemdia.com.br).

See ya, até mais!
