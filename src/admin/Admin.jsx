import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const DIAS = [
  { id: 0, nome: 'Domingo' },
  { id: 1, nome: 'Segunda-feira' },
  { id: 2, nome: 'Terça-feira' },
  { id: 3, nome: 'Quarta-feira' },
  { id: 4, nome: 'Quinta-feira' },
  { id: 5, nome: 'Sexta-feira' },
  { id: 6, nome: 'Sábado' }
]

const BUCKET = 'fotos-servicos'

function formatarPreco(preco) {
  return Number(preco || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

function formatarData(data) {
  if (!data) return ''

  const [ano, mes, dia] = data.split('-')

  return `${dia}/${mes}/${ano}`
}

function Admin() {
  const [servicos, setServicos] = useState([])
  const [horarios, setHorarios] = useState([])
  const [agendamentos, setAgendamentos] = useState([])

  const [dataAgenda, setDataAgenda] = useState(
    new Date().toISOString().split('T')[0]
  )

  const [carregando, setCarregando] = useState(true)
  const [carregandoAgenda, setCarregandoAgenda] = useState(false)
  const [enviandoFoto, setEnviandoFoto] = useState(false)

  const [nome, setNome] = useState('')
  const [categoria, setCategoria] = useState('Sobrancelhas')
  const [preco, setPreco] = useState('')
  const [descricao, setDescricao] = useState('')
  const [duracao, setDuracao] = useState('')
  const [foto, setFoto] = useState('')

  const [editando, setEditando] = useState(null)
  const [editNome, setEditNome] = useState('')
  const [editCategoria, setEditCategoria] = useState('Sobrancelhas')
  const [editPreco, setEditPreco] = useState('')
  const [editDescricao, setEditDescricao] = useState('')
  const [editDuracao, setEditDuracao] = useState('')
  const [editFoto, setEditFoto] = useState('')

  useEffect(() => {
    carregarTudo()
  }, [])

  useEffect(() => {
    if (dataAgenda) {
      carregarAgenda(dataAgenda)
    }
  }, [dataAgenda])

  async function carregarTudo() {
    await Promise.all([
      buscarServicos(),
      buscarHorarios()
    ])

    setCarregando(false)
  }

  async function buscarServicos() {
    const { data, error } = await supabase
      .from('servicos')
      .select('*')
      .order('created_at', {
        ascending: true
      })

    if (error) {
      console.error('Erro ao buscar serviços:', error)
      return
    }

    setServicos(data || [])
  }

  async function buscarHorarios() {
    const { data, error } = await supabase
      .from('horarios')
      .select('*')
      .order('dia_semana', {
        ascending: true
      })
      .order('hora_inicio', {
        ascending: true
      })

    if (error) {
      console.error('Erro ao buscar horários:', error)
      return
    }

    setHorarios(data || [])
  }

  async function carregarAgenda(data) {
    setCarregandoAgenda(true)

    const partes = data.split('-')

    const dataObj = new Date(
      Number(partes[0]),
      Number(partes[1]) - 1,
      Number(partes[2])
    )

    const diaSemana = dataObj.getDay()

    const {
      data: horariosData,
      error: horariosError
    } = await supabase
      .from('horarios')
      .select('*')
      .eq('dia_semana', diaSemana)
      .order('hora_inicio', {
        ascending: true
      })

    if (horariosError) {
      console.error(
        'Erro ao carregar horários da agenda:',
        horariosError
      )

      setCarregandoAgenda(false)
      return
    }

    setHorarios(horariosData || [])

    const {
      data: agendamentosData,
      error: agendamentosError
    } = await supabase
      .from('agendamentos')
      .select('*')
      .eq('data', data)
      .order('horario', {
        ascending: true
      })

    if (agendamentosError) {
      console.error(
        'Erro ao carregar agendamentos:',
        agendamentosError
      )

      setAgendamentos([])
    } else {
      setAgendamentos(agendamentosData || [])
    }

    setCarregandoAgenda(false)
  }

  async function enviarFoto(arquivo) {
    if (!arquivo) return null

    if (!arquivo.type.startsWith('image/')) {
      alert('Escolha uma imagem.')
      return null
    }

    if (arquivo.size > 5 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 5 MB.')
      return null
    }

    setEnviandoFoto(true)

    try {
      const extensao =
        arquivo.name.split('.').pop()?.toLowerCase() || 'jpg'

      const nomeArquivo =
        `${crypto.randomUUID()}.${extensao}`

      const caminho =
        `servicos/${nomeArquivo}`

      const {
        error: uploadError
      } = await supabase.storage
        .from(BUCKET)
        .upload(caminho, arquivo, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) {
        console.error(
          'Erro no upload:',
          uploadError
        )

        alert(
          'Erro ao enviar a foto: ' +
          uploadError.message
        )

        return null
      }

      const {
        data: urlData
      } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(caminho)

      return urlData.publicUrl
    } finally {
      setEnviandoFoto(false)
    }
  }

  async function selecionarFotoNova(e) {
    const arquivo = e.target.files?.[0]

    if (!arquivo) return

    const url = await enviarFoto(arquivo)

    if (url) {
      setFoto(url)
      alert('Foto enviada com sucesso! 📸')
    }
  }

  async function selecionarFotoEdicao(e) {
    const arquivo = e.target.files?.[0]

    if (!arquivo) return

    const url = await enviarFoto(arquivo)

    if (url) {
      setEditFoto(url)
      alert('Nova foto enviada com sucesso! 📸')
    }
  }

  async function adicionarServico(e) {
    e.preventDefault()

    if (!nome || !preco) {
      alert('Preencha o nome e o preço.')
      return
    }

    const { error } = await supabase
      .from('servicos')
      .insert([
        {
          nome,
          categoria,
          preco: Number(
            String(preco).replace(',', '.')
          ),
          descricao,
          duracao:
            duracao === ''
              ? null
              : Number(duracao),
          foto_url: foto || null,
          ativo: true
        }
      ])

    if (error) {
      alert(
        'Erro ao adicionar serviço: ' +
        error.message
      )

      return
    }

    setNome('')
    setPreco('')
    setDescricao('')
    setDuracao('')
    setFoto('')

    alert(
      'Serviço adicionado com sucesso! 💗'
    )

    await buscarServicos()
  }

  function abrirEdicao(servico) {
    setEditando(servico)

    setEditNome(servico.nome || '')

    setEditCategoria(
      servico.categoria || 'Sobrancelhas'
    )

    setEditPreco(servico.preco ?? '')
    setEditDescricao(servico.descricao || '')
    setEditDuracao(servico.duracao ?? '')
    setEditFoto(servico.foto_url || '')
  }

  function fecharEdicao() {
    setEditando(null)
    setEditNome('')
    setEditCategoria('Sobrancelhas')
    setEditPreco('')
    setEditDescricao('')
    setEditDuracao('')
    setEditFoto('')
  }

  async function salvarEdicao(e) {
    e.preventDefault()

    if (!editando) return

    if (!editNome || !editPreco) {
      alert('Preencha o nome e o preço.')
      return
    }

    const { error } = await supabase
      .from('servicos')
      .update({
        nome: editNome,
        categoria: editCategoria,
        preco: Number(
          String(editPreco).replace(',', '.')
        ),
        descricao: editDescricao,
        duracao:
          editDuracao === ''
            ? null
            : Number(editDuracao),
        foto_url: editFoto || null
      })
      .eq('id', editando.id)

    if (error) {
      alert(
        'Erro ao editar serviço: ' +
        error.message
      )

      return
    }

    alert(
      'Serviço atualizado com sucesso! 💗'
    )

    fecharEdicao()

    await buscarServicos()
  }

  async function alterarAtivoServico(servico) {
    const novoAtivo = !servico.ativo

    const { error } = await supabase
      .from('servicos')
      .update({
        ativo: novoAtivo
      })
      .eq('id', servico.id)

    if (error) {
      alert(
        'Erro ao alterar serviço: ' +
        error.message
      )

      return
    }

    await buscarServicos()
  }

  async function excluirServico(id) {
    const confirmar = window.confirm(
      'Deseja realmente excluir este serviço?'
    )

    if (!confirmar) return

    const { error } = await supabase
      .from('servicos')
      .delete()
      .eq('id', id)

    if (error) {
      alert(
        'Erro ao excluir serviço: ' +
        error.message
      )

      return
    }

    await buscarServicos()
  }

  async function criarHorariosDoDia(diaSemana) {
    const jaExiste = horarios.some(
      horario =>
        horario.dia_semana === diaSemana
    )

    if (jaExiste) {
      alert(
        'Esse dia já possui horários cadastrados.'
      )

      return
    }

    const novosHorarios = []

    for (let hora = 8; hora < 24; hora++) {
      novosHorarios.push({
        dia_semana: diaSemana,

        hora_inicio:
          String(hora).padStart(2, '0') +
          ':00:00',

        hora_fim:
          hora === 23
            ? '23:59:00'
            : String(hora + 1).padStart(
                2,
                '0'
              ) + ':00:00',

        ativo: true
      })
    }

    const { error } = await supabase
      .from('horarios')
      .insert(novosHorarios)

    if (error) {
      alert(
        'Erro ao criar horários: ' +
        error.message
      )

      return
    }

    alert(
      `Horários de ${DIAS[diaSemana].nome} criados!`
    )

    await buscarHorarios()
    await carregarAgenda(dataAgenda)
  }

  async function alternarHorario(horario) {
    const novoStatus = !horario.ativo

    const { error } = await supabase
      .from('horarios')
      .update({
        ativo: novoStatus
      })
      .eq('id', horario.id)

    if (error) {
      alert(
        'Erro ao alterar horário: ' +
        error.message
      )

      return
    }

    setHorarios(lista =>
      lista.map(item =>
        item.id === horario.id
          ? {
              ...item,
              ativo: novoStatus
            }
          : item
      )
    )
  }

  /*
    =====================================================
    KANBAN
    =====================================================
  */

  function normalizarStatus(status) {
    const valor =
      String(status || 'pendente')
        .trim()
        .toLowerCase()

    if (
      valor === 'feito' ||
      valor === 'feitos' ||
      valor === 'concluido' ||
      valor === 'concluído' ||
      valor === 'realizado' ||
      valor === 'realizados'
    ) {
      return 'feito'
    }

    if (
      valor === 'cancelado' ||
      valor === 'cancelados'
    ) {
      return 'cancelado'
    }

    return 'pendente'
  }

  async function alterarStatusKanban(
    agendamento,
    novoStatus
  ) {
    const { error } = await supabase
      .from('agendamentos')
      .update({
        status: novoStatus
      })
      .eq('id', agendamento.id)

    if (error) {
      alert(
        'Erro ao atualizar atendimento: ' +
        error.message
      )

      return
    }

    setAgendamentos(lista =>
      lista.map(item =>
        item.id === agendamento.id
          ? {
              ...item,
              status: novoStatus
            }
          : item
      )
    )
  }

  function encontrarServico(servicoId) {
    return servicos.find(
      servico =>
        String(servico.id) ===
        String(servicoId)
    )
  }

  function encontrarAgendamento(hora) {
    return agendamentos.find(
      agendamento => {
        const horaAgendada =
          String(
            agendamento.horario || ''
          ).slice(0, 5)

        const status =
          normalizarStatus(
            agendamento.status
          )

        return (
          horaAgendada === hora &&
          status !== 'cancelado'
        )
      }
    )
  }

  function renderizarCardKanban(
    agendamento,
    coluna
  ) {
    const servico =
      encontrarServico(
        agendamento.servico_id
      )

    const hora =
      String(
        agendamento.horario || ''
      ).slice(0, 5)

    return (
      <div
        key={agendamento.id}
        style={{
          background: '#fff',
          borderRadius: '18px',
          padding: '16px',
          marginBottom: '12px',
          boxShadow:
            '0 4px 15px rgba(0,0,0,0.07)',
          border:
            '1px solid #eeeeee'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <strong
            style={{
              fontSize: '20px'
            }}
          >
            {hora}
          </strong>

          <span
            style={{
              fontSize: '12px',
              padding: '5px 9px',
              borderRadius: '15px',
              background:
                coluna === 'feito'
                  ? '#e4f7e8'
                  : coluna === 'cancelado'
                  ? '#fde8e8'
                  : '#fff4d6'
            }}
          >
            {coluna === 'feito'
              ? '✓ Feito'
              : coluna === 'cancelado'
              ? '✕ Cancelado'
              : '⏳ Pendente'}
          </span>
        </div>

        <h3
          style={{
            margin:
              '12px 0 5px'
          }}
        >
          👤{' '}
          {agendamento.nome_cliente ||
            'Cliente'}
        </h3>

        <p
          style={{
            margin: '5px 0'
          }}
        >
          📱{' '}
          {agendamento.telefone ||
            'Telefone não informado'}
        </p>

        <p
          style={{
            margin: '5px 0'
          }}
        >
          💆{' '}
          {servico
            ? servico.nome
            : 'Serviço'}
        </p>

        {servico && (
          <p
            style={{
              margin: '5px 0',
              fontWeight: 'bold'
            }}
          >
            {formatarPreco(
              servico.preco
            )}
          </p>
        )}

        {coluna === 'pendente' && (
          <div
            style={{
              display: 'flex',
              gap: '8px',
              marginTop: '15px',
              flexWrap: 'wrap'
            }}
          >
            <button
              type="button"
              onClick={() =>
                alterarStatusKanban(
                  agendamento,
                  'feito'
                )
              }
              style={{
                flex: '1 1 120px',
                padding:
                  '10px 12px',
                border: 'none',
                borderRadius: '20px',
                background:
                  '#65a879',
                color: '#fff',
                cursor:
                  'pointer',
                fontWeight:
                  'bold'
              }}
            >
              ✓ Marcar como feito
            </button>

            <button
              type="button"
              onClick={() =>
                alterarStatusKanban(
                  agendamento,
                  'cancelado'
                )
              }
              style={{
                flex: '1 1 100px',
                padding:
                  '10px 12px',
                border: 'none',
                borderRadius: '20px',
                background:
                  '#c96c6c',
                color: '#fff',
                cursor:
                  'pointer',
                fontWeight:
                  'bold'
              }}
            >
              ✕ Cancelar
            </button>
          </div>
        )}

        {coluna === 'feito' && (
          <button
            type="button"
            onClick={() =>
              alterarStatusKanban(
                agendamento,
                'pendente'
              )
            }
            style={{
              width: '100%',
              marginTop: '15px',
              padding:
                '10px 12px',
              border: 'none',
              borderRadius: '20px',
              background: '#777',
              color: '#fff',
              cursor:
                'pointer',
              fontWeight:
                'bold'
            }}
          >
            ↩ Voltar para pendentes
          </button>
        )}

        {coluna === 'cancelado' && (
          <button
            type="button"
            onClick={() =>
              alterarStatusKanban(
                agendamento,
                'pendente'
              )
            }
            style={{
              width: '100%',
              marginTop: '15px',
              padding:
                '10px 12px',
              border: 'none',
              borderRadius: '20px',
              background: '#777',
              color: '#fff',
              cursor:
                'pointer',
              fontWeight:
                'bold'
            }}
          >
            ↩ Reabrir atendimento
          </button>
        )}
      </div>
    )
  }

  /*
    =====================================================
    LOADING
    =====================================================
  */

  if (carregando) {
    return (
      <div className="admin-page">
        <main className="admin-content">
          <section className="admin-card">
            <h2>
              Carregando painel...
            </h2>
          </section>
        </main>
      </div>
    )
  }

  /*
    =====================================================
    DATA / DIA
    =====================================================
  */

  const diaSelecionado = (() => {
    const partes =
      dataAgenda.split('-')

    if (partes.length !== 3) {
      return 0
    }

    return new Date(
      Number(partes[0]),
      Number(partes[1]) - 1,
      Number(partes[2])
    ).getDay()
  })()

  const horariosDoDia =
    horarios
      .filter(
        horario =>
          horario.dia_semana ===
          diaSelecionado
      )
      .sort((a, b) =>
        String(
          a.hora_inicio
        ).localeCompare(
          String(b.hora_inicio)
        )
      )

  /*
    =====================================================
    AGENDAMENTOS DO KANBAN
    =====================================================
  */

  const pendentes =
    agendamentos.filter(
      agendamento =>
        normalizarStatus(
          agendamento.status
        ) === 'pendente'
    )

  const feitos =
    agendamentos.filter(
      agendamento =>
        normalizarStatus(
          agendamento.status
        ) === 'feito'
    )

  const cancelados =
    agendamentos.filter(
      agendamento =>
        normalizarStatus(
          agendamento.status
        ) === 'cancelado'
    )

  return (
    <div className="admin-page">

      <header className="admin-header">
        <div>
          <span className="admin-tag">
            PAINEL ADMINISTRATIVO
          </span>

          <h1>
            Giovana França
          </h1>

          <p>
            Serviços, horários e agenda
          </p>
        </div>
      </header>

      <main className="admin-content">

        {/* =====================================================
            KANBAN
        ====================================================== */}

        <section className="admin-card">

          <h2>
            📋 Atendimentos
          </h2>

          <p>
            Organize os atendimentos da Giovana
            pelo status.
          </p>

          <label>
            Data dos atendimentos
          </label>

          <input
            type="date"
            value={dataAgenda}
            onChange={e =>
              setDataAgenda(
                e.target.value
              )
            }
            style={{
              maxWidth: '300px'
            }}
          />

          <h3
            style={{
              marginTop: '20px'
            }}
          >
            📅 {formatarData(dataAgenda)}
          </h3>

          {carregandoAgenda ? (
            <p>
              Carregando atendimentos...
            </p>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '18px',
                marginTop: '20px'
              }}
            >

              {/* PENDENTES */}

              <div
                style={{
                  background:
                    '#fffaf0',
                  borderRadius:
                    '20px',
                  padding:
                    '16px',
                  minHeight:
                    '180px',
                  border:
                    '1px solid #f1dfae'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent:
                      'space-between',
                    alignItems:
                      'center',
                    marginBottom:
                      '15px'
                  }}
                >
                  <h3
                    style={{
                      margin: 0
                    }}
                  >
                    🟡 Pendentes
                  </h3>

                  <strong>
                    {pendentes.length}
                  </strong>
                </div>

                {pendentes.length === 0 ? (
                  <p>
                    Nenhum atendimento
                    pendente.
                  </p>
                ) : (
                  pendentes.map(
                    agendamento =>
                      renderizarCardKanban(
                        agendamento,
                        'pendente'
                      )
                  )
                )}
              </div>

              {/* FEITOS */}

              <div
                style={{
                  background:
                    '#f3fff5',
                  borderRadius:
                    '20px',
                  padding:
                    '16px',
                  minHeight:
                    '180px',
                  border:
                    '1px solid #cbe8d0'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent:
                      'space-between',
                    alignItems:
                      'center',
                    marginBottom:
                      '15px'
                  }}
                >
                  <h3
                    style={{
                      margin: 0
                    }}
                  >
                    🟢 Feitos
                  </h3>

                  <strong>
                    {feitos.length}
                  </strong>
                </div>

                {feitos.length === 0 ? (
                  <p>
                    Nenhum atendimento
                    realizado.
                  </p>
                ) : (
                  feitos.map(
                    agendamento =>
                      renderizarCardKanban(
                        agendamento,
                        'feito'
                      )
                  )
                )}
              </div>

              {/* CANCELADOS */}

              <div
                style={{
                  background:
                    '#fff5f5',
                  borderRadius:
                    '20px',
                  padding:
                    '16px',
                  minHeight:
                    '180px',
                  border:
                    '1px solid #f0cccc'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent:
                      'space-between',
                    alignItems:
                      'center',
                    marginBottom:
                      '15px'
                  }}
                >
                  <h3
                    style={{
                      margin: 0
                    }}
                  >
                    🔴 Cancelados
                  </h3>

                  <strong>
                    {cancelados.length}
                  </strong>
                </div>

                {cancelados.length === 0 ? (
                  <p>
                    Nenhum atendimento
                    cancelado.
                  </p>
                ) : (
                  cancelados.map(
                    agendamento =>
                      renderizarCardKanban(
                        agendamento,
                        'cancelado'
                      )
                  )
                )}
              </div>

            </div>
          )}
        </section>

        {/* =====================================================
            AGENDA / HORÁRIOS
        ====================================================== */}

        <section className="admin-card">

          <h2>
            📅 Agenda de atendimentos
          </h2>

          <p>
            Escolha uma data para visualizar
            os horários.
          </p>

          <label>
            Data da agenda
          </label>

          <input
            type="date"
            value={dataAgenda}
            onChange={e =>
              setDataAgenda(
                e.target.value
              )
            }
            style={{
              maxWidth: '300px'
            }}
          />

          <h3
            style={{
              marginTop: '25px'
            }}
          >
            {formatarData(dataAgenda)}
          </h3>

          {carregandoAgenda ? (
            <p>
              Carregando agenda...
            </p>
          ) : horariosDoDia.length === 0 ? (
            <div
              style={{
                padding: '20px',
                borderRadius: '15px',
                background: '#f8f8f8',
                marginTop: '15px'
              }}
            >
              <strong>
                Não há horários de atendimento
                neste dia.
              </strong>

              <p>
                Você pode criar os horários
                abaixo na área de controle.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection:
                  'column',
                gap: '12px',
                marginTop: '20px'
              }}
            >

              {horariosDoDia.map(
                horario => {

                  const hora =
                    String(
                      horario.hora_inicio
                    ).slice(0, 5)

                  const agendamento =
                    encontrarAgendamento(
                      hora
                    )

                  const servico =
                    agendamento
                      ? encontrarServico(
                          agendamento.servico_id
                        )
                      : null

                  return (
                    <div
                      key={
                        horario.id
                      }
                      style={{
                        padding:
                          '16px',
                        borderRadius:
                          '16px',
                        border:
                          '1px solid #eee',
                        background:
                          agendamento
                            ? '#fff4f7'
                            : horario.ativo
                            ? '#f7fff8'
                            : '#f1f1f1'
                      }}
                    >

                      <div
                        style={{
                          display:
                            'flex',
                          justifyContent:
                            'space-between',
                          alignItems:
                            'center',
                          gap:
                            '15px',
                          flexWrap:
                            'wrap'
                        }}
                      >

                        <div>

                          <strong
                            style={{
                              fontSize:
                                '20px'
                            }}
                          >
                            {hora}
                          </strong>

                          <div
                            style={{
                              marginTop:
                                '5px'
                            }}
                          >

                            {agendamento ? (
                              <span>
                                🟡 Agendado
                              </span>
                            ) : horario.ativo ? (
                              <span>
                                🟢 Disponível
                              </span>
                            ) : (
                              <span>
                                🔴 Fechado
                              </span>
                            )}

                          </div>

                        </div>

                        {agendamento ? (

                          <div
                            style={{
                              flex:
                                '1 1 300px'
                            }}
                          >

                            <strong>
                              👤{' '}
                              {
                                agendamento.nome_cliente
                              }
                            </strong>

                            <p
                              style={{
                                margin:
                                  '5px 0'
                              }}
                            >
                              📱{' '}
                              {
                                agendamento.telefone
                              }
                            </p>

                            <p
                              style={{
                                margin:
                                  '5px 0'
                              }}
                            >
                              💆{' '}
                              {servico
                                ? servico.nome
                                : 'Serviço'}
                            </p>

                            <small>
                              Status:{' '}
                              {
                                agendamento.status ||
                                'pendente'
                              }
                            </small>

                          </div>

                        ) : (

                          <button
                            type="button"
                            onClick={() =>
                              alternarHorario(
                                horario
                              )
                            }
                            style={{
                              padding:
                                '10px 16px',
                              border:
                                'none',
                              borderRadius:
                                '20px',
                              background:
                                horario.ativo
                                  ? '#d88baa'
                                  : '#777',
                              color:
                                '#fff',
                              cursor:
                                'pointer',
                              fontWeight:
                                'bold'
                            }}
                          >
                            {horario.ativo
                              ? 'Fechar horário'
                              : 'Abrir horário'}
                          </button>

                        )}

                      </div>

                    </div>
                  )
                }
              )}

            </div>
          )}

        </section>

        {/* =====================================================
            CONTROLE DE HORÁRIOS
        ====================================================== */}

        <section className="admin-card">

          <h2>
            🕐 Controle de horários
          </h2>

          <p>
            Clique para abrir ou fechar os
            horários para os clientes.
          </p>

          {DIAS.map(dia => {

            const horariosDoDia =
              horarios.filter(
                horario =>
                  horario.dia_semana ===
                  dia.id
              )

            return (
              <div
                key={dia.id}
                style={{
                  marginBottom:
                    '30px'
                }}
              >

                <div
                  style={{
                    display:
                      'flex',
                    alignItems:
                      'center',
                    justifyContent:
                      'space-between',
                    marginBottom:
                      '12px',
                    gap:
                      '10px'
                  }}
                >

                  <h3>
                    {dia.nome}
                  </h3>

                  {horariosDoDia.length ===
                    0 && (
                    <button
                      className="admin-button"
                      type="button"
                      onClick={() =>
                        criarHorariosDoDia(
                          dia.id
                        )
                      }
                    >
                      Criar horários
                    </button>
                  )}

                </div>

                {horariosDoDia.length >
                  0 && (

                  <div
                    style={{
                      display:
                        'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(105px, 1fr))',
                      gap:
                        '8px'
                    }}
                  >

                    {horariosDoDia.map(
                      horario => (

                        <button
                          key={
                            horario.id
                          }
                          type="button"
                          onClick={() =>
                            alternarHorario(
                              horario
                            )
                          }
                          style={{
                            padding:
                              '12px 6px',
                            borderRadius:
                              '12px',
                            border:
                              '1px solid #ddd',
                            cursor:
                              'pointer',
                            background:
                              horario.ativo
                                ? '#d88baa'
                                : '#eeeeee',
                            color:
                              horario.ativo
                                ? '#fff'
                                : '#777',
                            fontWeight:
                              'bold'
                          }}
                        >

                          {String(
                            horario.hora_inicio
                          ).slice(0, 5)}

                          <br />

                          <small>
                            {horario.ativo
                              ? '🟢 Aberto'
                              : '🔴 Fechado'}
                          </small>

                        </button>

                      )
                    )}

                  </div>

                )}

              </div>
            )
          })}

        </section>

        {/* =====================================================
            ADICIONAR SERVIÇO
        ====================================================== */}

        <section className="admin-card">

          <h2>
            ➕ Adicionar serviço
          </h2>

          <form
            onSubmit={
              adicionarServico
            }
          >

            <label>
              Nome do serviço
            </label>

            <input
              type="text"
              value={nome}
              onChange={e =>
                setNome(
                  e.target.value
                )
              }
              placeholder="Ex.: Design de sobrancelhas"
              required
            />

            <label>
              Categoria
            </label>

            <select
              value={categoria}
              onChange={e =>
                setCategoria(
                  e.target.value
                )
              }
            >
              <option value="Sobrancelhas">
                Sobrancelhas
              </option>

              <option value="Procedimentos">
                Procedimentos
              </option>

              <option value="Combos Promocionais">
                Combos Promocionais
              </option>
            </select>

            <label>
              Preço
            </label>

            <input
              type="text"
              value={preco}
              onChange={e =>
                setPreco(
                  e.target.value
                )
              }
              placeholder="Ex.: 50,00"
              required
            />

            <label>
              Descrição
            </label>

            <textarea
              value={descricao}
              onChange={e =>
                setDescricao(
                  e.target.value
                )
              }
              placeholder="Descrição do serviço"
            />

            <label>
              Duração em minutos
            </label>

            <input
              type="number"
              value={duracao}
              onChange={e =>
                setDuracao(
                  e.target.value
                )
              }
              placeholder="Ex.: 60"
            />

            <label>
              Foto do serviço
            </label>

            <input
              type="file"
              accept="image/*"
              onChange={
                selecionarFotoNova
              }
              disabled={
                enviandoFoto
              }
            />

            {enviandoFoto && (
              <p>
                📤 Enviando foto...
              </p>
            )}

            {foto && (
              <div
                style={{
                  marginTop:
                    '10px'
                }}
              >

                <img
                  src={foto}
                  alt="Prévia"
                  style={{
                    width:
                      '150px',
                    height:
                      '150px',
                    objectFit:
                      'cover',
                    borderRadius:
                      '15px'
                  }}
                />

              </div>
            )}

            <button
              className="admin-button"
              type="submit"
              disabled={
                enviandoFoto
              }
            >
              + Adicionar serviço
            </button>

          </form>

        </section>

        {/* =====================================================
            SERVIÇOS CADASTRADOS
        ====================================================== */}

        <section className="admin-card">

          <h2>
            💗 Serviços cadastrados
          </h2>

          {servicos.length === 0 ? (

            <p>
              Nenhum serviço cadastrado.
            </p>

          ) : (

            <div
              style={{
                display:
                  'flex',
                flexDirection:
                  'column',
                gap:
                  '12px'
              }}
            >

              {servicos.map(
                servico => (

                  <div
                    key={
                      servico.id
                    }
                    style={{
                      padding:
                        '16px',
                      border:
                        '1px solid #eee',
                      borderRadius:
                        '15px'
                    }}
                  >

                    {servico.foto_url && (

                      <img
                        src={
                          servico.foto_url
                        }
                        alt={
                          servico.nome
                        }
                        style={{
                          width:
                            '100%',
                          maxWidth:
                            '300px',
                          height:
                            '180px',
                          objectFit:
                            'cover',
                          borderRadius:
                            '15px',
                          marginBottom:
                            '12px'
                        }}
                      />

                    )}

                    <span>
                      {servico.categoria}
                    </span>

                    <h3>
                      {servico.nome}
                    </h3>

                    <p>
                      {servico.descricao}
                    </p>

                    <strong>
                      {formatarPreco(
                        servico.preco
                      )}
                    </strong>

                    {servico.duracao && (
                      <p>
                        ⏱️{' '}
                        {servico.duracao}{' '}
                        minutos
                      </p>
                    )}

                    <div
                      style={{
                        display:
                          'flex',
                        gap:
                          '8px',
                        flexWrap:
                          'wrap',
                        marginTop:
                          '12px'
                      }}
                    >

                      <button
                        className="admin-button"
                        type="button"
                        onClick={() =>
                          abrirEdicao(
                            servico
                          )
                        }
                      >
                        ✏️ Editar
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          alterarAtivoServico(
                            servico
                          )
                        }
                        style={{
                          padding:
                            '10px 15px',
                          border:
                            'none',
                          borderRadius:
                            '20px',
                          background:
                            servico.ativo
                              ? '#65a879'
                              : '#777',
                          color:
                            '#fff',
                          cursor:
                            'pointer',
                          fontWeight:
                            'bold'
                        }}
                      >
                        {servico.ativo
                          ? '🟢 Ativo'
                          : '🔴 Inativo'}
                      </button>

                      <button
                        className="delete-button"
                        type="button"
                        onClick={() =>
                          excluirServico(
                            servico.id
                          )
                        }
                      >
                        🗑️ Excluir
                      </button>

                    </div>

                  </div>

                )
              )}

            </div>

          )}

        </section>

      </main>

      {/* =====================================================
          MODAL DE EDIÇÃO
      ====================================================== */}

      {editando && (

        <div
          style={{
            position:
              'fixed',
            inset: 0,
            background:
              'rgba(0,0,0,0.55)',
            display:
              'flex',
            alignItems:
              'center',
            justifyContent:
              'center',
            padding:
              '20px',
            zIndex:
              9999,
            overflowY:
              'auto'
          }}
        >

          <div
            style={{
              width:
                '100%',
              maxWidth:
                '550px',
              background:
                '#fff',
              borderRadius:
                '22px',
              padding:
                '25px',
              boxSizing:
                'border-box'
            }}
          >

            <h2>
              ✏️ Editar serviço
            </h2>

            <p>
              Altere as informações
              do serviço.
            </p>

            <form
              onSubmit={
                salvarEdicao
              }
            >

              <label>
                Nome do serviço
              </label>

              <input
                type="text"
                value={
                  editNome
                }
                onChange={e =>
                  setEditNome(
                    e.target.value
                  )
                }
                required
              />

              <label>
                Categoria
              </label>

              <select
                value={
                  editCategoria
                }
                onChange={e =>
                  setEditCategoria(
                    e.target.value
                  )
                }
              >

                <option value="Sobrancelhas">
                  Sobrancelhas
                </option>

                <option value="Procedimentos">
                  Procedimentos
                </option>

                <option value="Combos Promocionais">
                  Combos Promocionais
                </option>

              </select>

              <label>
                Preço
              </label>

              <input
                type="text"
                value={
                  editPreco
                }
                onChange={e =>
                  setEditPreco(
                    e.target.value
                  )
                }
                required
              />

              <label>
                Descrição
              </label>

              <textarea
                value={
                  editDescricao
                }
                onChange={e =>
                  setEditDescricao(
                    e.target.value
                  )
                }
              />

              <label>
                Duração em minutos
              </label>

              <input
                type="number"
                value={
                  editDuracao
                }
                onChange={e =>
                  setEditDuracao(
                    e.target.value
                  )
                }
              />

              <label>
                Nova foto
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={
                  selecionarFotoEdicao
                }
                disabled={
                  enviandoFoto
                }
              />

              {enviandoFoto && (
                <p>
                  📤 Enviando foto...
                </p>
              )}

              {editFoto && (

                <img
                  src={
                    editFoto
                  }
                  alt="Prévia"
                  style={{
                    width:
                      '150px',
                    height:
                      '150px',
                    objectFit:
                      'cover',
                    borderRadius:
                      '15px',
                    marginTop:
                      '10px'
                  }}
                />

              )}

              <div
                style={{
                  display:
                    'flex',
                  gap:
                    '10px',
                  marginTop:
                    '20px',
                  flexWrap:
                    'wrap'
                }}
              >

                <button
                  className="admin-button"
                  type="submit"
                  disabled={
                    enviandoFoto
                  }
                >
                  💾 Salvar alterações
                </button>

                <button
                  type="button"
                  onClick={
                    fecharEdicao
                  }
                  style={{
                    padding:
                      '12px 18px',
                    border:
                      'none',
                    borderRadius:
                      '20px',
                    background:
                      '#777',
                    color:
                      '#fff',
                    cursor:
                      'pointer',
                    fontWeight:
                      'bold'
                  }}
                >
                  Cancelar
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  )
}

export default Admin