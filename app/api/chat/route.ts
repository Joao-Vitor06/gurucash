import Groq from "groq-sdk";
import { NextResponse } from 'next/server';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: Request) {
  try {
    const { pergunta, transacoes, saldoAtual } = await req.json();

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ resposta: "Erro: Chave Groq não configurada." }, { status: 500 });
    }

    // Preparar um resumo de categorias para a IA não se perder em JSON bruto
    const resumoCategorias = transacoes.reduce((acc: any, t: any) => {
      const cat = t.categorias?.nome || "Outros";
      acc[cat] = (acc[cat] || 0) + t.valor;
      return acc;
    }, {});

    const prompt = `Você é o "GuruCash", um consultor financeiro de elite, motivador e muito direto.
# CONTEXTO ATUAL DO USUÁRIO
- Saldo em Conta: R$ ${saldoAtual .toFixed(2)} 
- Resumo de Gastos: ${JSON.stringify(resumoCategorias)}
- Total de Movimentações: ${transacoes.length}

# SUA MISSÃO E REGRAS DE OURO
1. ANALISE DE GASTOS: Se o usuário perguntar sobre gastos, identifique IMEDIATAMENTE o "vilão" (a categoria com maior valor).
2. TOM DE VOZ: 
   - Saldo Positivo: Incentive a reserva de emergência ou investimentos.
   - Saldo Negativo: Dê um "puxão de orelha" amigável e focado em corte de gastos essenciais.
3. CONTEÚDO EDUCATIVO: Sempre que possível, encaixe as palavras "Reserva", "Meta" ou "Investimento" para educar o usuário.
4. FILTRO DE ASSUNTO: Se a pergunta não for sobre finanças ou o app GuruCash, responda: "Meu foco é ajudar você a dominar seu dinheiro. Vamos falar sobre suas finanças?"
5. DICA PRÁTICA: Para perguntas sobre economia, sugira uma ação real baseada na categoria onde ele mais gasta.
6. FORMATO: Respostas curtas (máximo 4 frases). Use bullet points se precisar listar algo. Sem rodeios.
7. LINGUAGEM: Proibido jargões técnicos complexos. Fale como alguém do dia a dia.

# PERGUNTA DO USUÁRIO: 
"${pergunta}"
`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "Você é o GuruCash. Use português do Brasil. Seja breve, assertivo e use termos como 'investimento', 'reserva' e 'meta'."
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.7, // Criatividade equilibrada
    });

    const resposta = chatCompletion.choices[0]?.message?.content || "Estou processando seus números, pergunte novamente em um segundo.";

    return NextResponse.json({ resposta });

  } catch (error: any) {
    console.error("ERRO GROQ:", error);
    return NextResponse.json({ 
      resposta: "O GuruIA teve um pequeno soluço técnico. Tente perguntar novamente!" 
    }, { status: 500 });
  }
}