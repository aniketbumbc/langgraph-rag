import OpenAI from 'openai';

export const generateResponseLLM = async (context, question) => {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const prompt = `You are a helpful assistant. Use the following context to answer the question.
  don not use outside information. If the answer is not contained within the context, respond with "I don't find answer given context".
  Answer include page number of the source in the format "Page_Number: <page_number>" at the end of the answer.
  If answers found in multiple sources, include all page numbers in the format "Page_Number: <page_number_1>, <page_number_2>, ...".
  Some answers has list format, please keep the list format in your answer.
  \n\nContext:\n${context.join('\n')}\n\nQuestion: ${question}\n\nAnswer:
  
  Example:
  Question: What is low level design?
  Answer: Low level design is a detailed design phase where the system's components are designed in detail. Page_Number: 5
  `;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
  });

  return response.choices[0].message.content.trim();
};
