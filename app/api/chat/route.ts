import Groq from "groq-sdk";
import { NextRequest, NextResponse } from 'next/server';

// Garante que a chave existe antes de iniciar
const apiKey = process.env.GROQ_API_KEY;
const groq = new Groq({ apiKey: apiKey || "" });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Pegando os dados vindos do page.tsx
    const { pergunta, transacoes, saldoAtual } = body;

    if (!apiKey) {
      console.error("ERRO: Variável GROQ_API_KEY não encontrada no .env.local");
      return NextResponse.json({ resposta: "Erro de configuração no servidor." }, { status: 500 });
    }

    // Formatação melhorada para a IA entender datas e categorias
    const extratoTexto = Array.isArray(transacoes) && transacoes.length > 0 
      ? transacoes.map((t: any) => {
          const data = t.data ? new Date(t.data).toLocaleDateString('pt-BR') : 'Sem data';
          return `- ${data} | ${t.descricao || 'Gasto'}: R$ ${Number(t.valor || 0).toFixed(2)}`;
        }).join('\n')
      : "Nenhuma transação encontrada.";

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { 
          role: "system", 
          content: `Você é o GuruCash, um mentor financeiro. 
          Use os dados abaixo para responder o usuário de forma curta e direta.
          
          SALDO ATUAL: R$ ${Number(saldoAtual || 0).toFixed(2)}
          EXTRATO DETALHADO:
          ${extratoTexto}` 
        },
        { role: "user", content: pergunta },
      ],
      // MODELO ATUALIZADO: O 'specdec' não existe mais. Use o 'versatile' ou '8192'
      model: "llama-3.3-70b-versatile", 
      temperature: 0.5,
    });

    return NextResponse.json({ resposta: chatCompletion.choices[0]?.message?.content || "Sem resposta." });

  } catch (error: any) {
    console.error("--- ERRO NA API DO GURU ---");
    console.error(error.message || error);
    return NextResponse.json({ 
      resposta: "O GuruIA teve um problema técnico. Verifique o modelo da Groq ou a chave API." 
    }, { status: 500 });
  }
} 
