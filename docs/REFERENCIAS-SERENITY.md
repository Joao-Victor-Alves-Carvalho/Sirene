# Referências para projetos do Serenity

O Sirene está preparado para reconhecer, no futuro, um projeto musical criado no Serenity. Nesta fase ele só guarda uma referência escrita pela pessoa. O app não procura, abre, recebe nem envia nada ao Serenity.

## O que já existe

Na ficha de uma música, em **Projeto no Serenity**, dá para anotar o nome do projeto e, se houver, um identificador. A informação fica em `repertorio.pecas[].referencia`, dentro do progresso, e entra no backup.

O formato está em `src/lib/referenciaExterna.ts`:

| Campo | Obrigatório | Conteúdo |
| --- | --- | --- |
| `formato` | Sim | Versão do formato. Hoje é `1` |
| `origem` | Sim | Sempre `serenity` |
| `titulo` | Sim | Nome do projeto, até 120 caracteres |
| `projeto` | Não | Identificador estável na origem. Trocar o título não deve mudá-lo |
| `versao` | Não | Versão do projeto que foi praticada |
| `bpm` | Não | Andamento inteiro, de 20 a 400 |
| `compasso` | Não | Por exemplo, `4/4` ou `6/8` |
| `tom` | Não | Texto livre |
| `secoes` | Não | Lista com `nome`, `compassoInicial` e `compassos` |

Campos desconhecidos são ignorados na leitura. Uma referência sem título, origem ou formato é descartada sem afetar a ficha.

```json
{
  "formato": 1,
  "origem": "serenity",
  "projeto": "identificador-estavel",
  "titulo": "Nome da composição",
  "bpm": 84,
  "compasso": "4/4",
  "secoes": [{ "nome": "Ponte", "compassoInicial": 17, "compassos": 8 }]
}
```

## Caminho sugerido para a integração

1. O Serenity exporta MusicXML ou MIDI, que o Sirene já sabe ler no aparelho.
2. Um arquivo com a referência acima acompanha a partitura.
3. Ao importar, o Sirene cria a ficha, liga a partitura e transforma cada seção em uma parte para praticar.
4. Uma versão nova do mesmo `projeto` atualiza a ficha e mantém o histórico.

O transporte deve ser por arquivo escolhido pela pessoa ou pelo menu Compartilhar. Isso mantém o Sirene sem conta, servidor ou rede.

## O que precisa ser decidido antes

- Se o Serenity terá um identificador estável por projeto.
- Se a partitura e a referência virão juntas em um só arquivo.
- O que fazer com as tentativas de um trecho quando as notas dele mudarem.
