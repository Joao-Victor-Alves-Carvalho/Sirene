import { useEffect, useState } from 'react'
import { listarFaixas } from '../../lib/biblioteca'
import { listarFolhas } from '../../lib/caderno'
import { listarMusicasLocais } from '../../lib/repertorioLocal'
import type { VinculoMaterial } from '../../lib/repertorioPessoal'

const grupos = [
  { tipo: 'partitura', nome: 'Minhas partituras', lugar: 'Tocar' },
  { tipo: 'caderno', nome: 'Caderno', lugar: 'Caderno' },
  { tipo: 'faixa', nome: 'Acervo', lugar: 'Acervo' },
] as const

const chave = ({ tipo, id }: Pick<VinculoMaterial, 'tipo' | 'id'>) => `${tipo}/${id}`
const destino = ({ tipo, id }: VinculoMaterial) => tipo === 'partitura' ? `#tocar/${id}` : tipo === 'caderno' ? `#caderno/${id}` : '#acervo'

/** Liga a ficha ao que já está no aparelho. Os arquivos continuam onde estão. */
export function MateriaisDaPeca({ vinculos, mudar }: { vinculos: readonly VinculoMaterial[]; mudar: (vinculos: readonly VinculoMaterial[]) => void }) {
  const [materiais, definirMateriais] = useState<VinculoMaterial[]>()

  useEffect(() => {
    let ativo = true
    void Promise.all([
      listarMusicasLocais().then((lista) => lista.map(({ id, titulo }): VinculoMaterial => ({ tipo: 'partitura', id, nome: titulo })), () => []),
      listarFolhas().then((lista) => lista.map(({ id, titulo }): VinculoMaterial => ({ tipo: 'caderno', id, nome: titulo })), () => []),
      listarFaixas().then((lista) => lista.map(({ id, titulo }): VinculoMaterial => ({ tipo: 'faixa', id, nome: titulo })), () => []),
    ]).then((listas) => { if (ativo) definirMateriais(listas.flat()) })
    return () => { ativo = false }
  }, [])

  const ligados = new Set(vinculos.map(chave))
  const livres = materiais?.filter((item) => !ligados.has(chave(item))) ?? []
  return (
    <>
      {vinculos.length > 0 && <ul className="materiais-peca">
        {vinculos.map((vinculo) => {
          const aqui = !materiais || materiais.some((item) => chave(item) === chave(vinculo))
          return <li key={chave(vinculo)}>
            {aqui ? <a href={destino(vinculo)}>{vinculo.nome}</a> : <span>{vinculo.nome}. Não está neste aparelho.</span>}
            <small>{grupos.find(({ tipo }) => tipo === vinculo.tipo)!.lugar}</small>
            <button type="button" aria-label={`Desligar ${vinculo.nome}`} onClick={() => mudar(vinculos.filter((item) => item !== vinculo))}>Desligar</button>
          </li>
        })}
      </ul>}
      {livres.length > 0 ? <label className="campo">Ligar um material
        <select value="" onChange={(e) => {
          const novo = livres.find((item) => chave(item) === e.currentTarget.value)
          if (novo) mudar([...vinculos, novo])
        }}>
          <option value="">Escolher</option>
          {grupos.map(({ tipo, nome }) => livres.some((item) => item.tipo === tipo) && <optgroup key={tipo} label={nome}>
            {livres.filter((item) => item.tipo === tipo).map((item) => <option key={item.id} value={chave(item)}>{item.nome}</option>)}
          </optgroup>)}
        </select>
      </label> : materiais && vinculos.length === 0 && <p>Importe uma partitura no Tocar, uma cifra no Caderno ou um áudio no Acervo para ligar aqui.</p>}
    </>
  )
}
