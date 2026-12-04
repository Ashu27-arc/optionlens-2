import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  ExplainService,
  StrategyExplainContext,
} from './explain-service.interface.js';
import {
  buildExplainUserPrompt,
  EXPLAIN_STRATEGY_SYSTEM_PROMPT,
} from './prompts/explain-strategy.prompt.js';

@Injectable()
export class RealExplainService implements ExplainService {
  readonly providerName = 'real';

  constructor(private readonly configService: ConfigService) {}

  async explain(ctx: StrategyExplainContext): Promise<string> {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'OPENAI_API_KEY is not configured for AI_PROVIDER=real',
      );
    }

    const model =
      this.configService.get<string>('OPENAI_MODEL') ?? 'gpt-4o-mini';

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: EXPLAIN_STRATEGY_SYSTEM_PROMPT },
          { role: 'user', content: buildExplainUserPrompt(ctx) },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new ServiceUnavailableException(
        `LLM provider error (${response.status}): ${errText}`,
      );
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new ServiceUnavailableException('Empty response from LLM provider');
    }
    return content;
  }
}
