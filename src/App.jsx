import { useEffect, useState } from 'react'
import './App.css'
import Admin from './admin/Admin'
import LoginAdmin from './admin/LoginAdmin'
import { supabase } from './supabase'
const CATEGORIAS = [
  'Sobrancelhas',
  'Procedimentos',
  'Combos Promocionais'
]
function formatarPreco(preco) {
  return Number(preco || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}
function dataHojeLocal() {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}
function obterDiaSemana(data) {
  const [ano, mes, dia] = data.split('-')
  return new Date(
    Number(ano),
    Number(mes) - 1,
    Number(dia)
  ).getDay()
}
function App() {
  const [pagina, setPagina] = useState('inicio')
  const [categoria, setCategoria] =
    useState('Sobrancelhas')
  const [servicoSelecionado, setServicoSelecionado] =
    useState('')
  const [admin, setAdmin] = useState(false)
  const [adminLogado, setAdminLogado] =
    useState(false)
  const [servicos, setServicos] =
    useState([])
  const [carregando, setCarregando] =
    useState(true)
  const [nomeCliente, setNomeCliente] =
    useState('')
  const [telefoneCliente, setTelefoneCliente] =
    useState('')
  const [dataSelecionada, setDataSelecionada] =
    useState('')
  const [horarioSelecionado, setHorarioSelecionado] =
    useState('')
  const [horariosDisponiveis, setHorariosDisponiveis] =
    useState([])
  const [carregandoHorarios, setCarregandoHorarios] =
    useState(false)
  useEffect(() => {
    buscarServicos()
  }, [])
  useEffect(() => {
    if (dataSelecionada) {
      buscarHorariosDisponiveis(
        dataSelecionada
      )
    } else {
      setHorariosDisponiveis([])
      setHorarioSelecionado('')
    }
  }, [dataSelecionada])
  async function buscarServicos() {
    setCarregando(true)
    const { data, error } = await supabase
      .from('servicos')
      .select('*')
      .eq('ativo', true)
      .order('created_at', {
        ascending: true
      })
    if (error) {
      console.error(
        'Erro ao buscar serviços:',
        error
      )
      setCarregando(false)
      return
    }
    setServicos(data || [])
    setCarregando(false)
  }
  async function buscarHorariosDisponiveis(data) {
    setCarregandoHorarios(true)
    setHorarioSelecionado('')
    const diaSemana =
      obterDiaSemana(data)
    const {
      data: horariosBanco,
      error: erroHorarios
    } = await supabase
      .from('horarios')
      .select('*')
      .eq('dia_semana', diaSemana)
      .eq('ativo', true)
      .order('hora_inicio', {
        ascending: true
      })
    if (erroHorarios) {
      console.error(
        'Erro ao buscar horários:',
        erroHorarios
      )
      setHorariosDisponiveis([])
      setCarregandoHorarios(false)
      return
    }
    const {
      data: agendamentos,
      error: erroAgendamentos
    } = await supabase
      .from('agendamentos')
      .select('horario, status')
      .eq('data', data)
    if (erroAgendamentos) {
      console.error(
        'Erro ao buscar agendamentos:',
        erroAgendamentos
      )
      setHorariosDisponiveis([])
      setCarregandoHorarios(false)
      return
    }
    const horariosOcupados =
      (agendamentos || [])
        .filter(agendamento => {
          const status =
            String(
              agendamento.status || ''
            ).toLowerCase()
          return status !== 'cancelado'
        })
        .map(agendamento =>
          String(
            agendamento.horario || ''
          ).slice(0, 5)
        )
    const horariosGerados = []
    ;(horariosBanco || []).forEach(
      horario => {
        const inicio =
          String(
            horario.hora_inicio
          ).slice(0, 5)
        const fim =
          String(
            horario.hora_fim
          ).slice(0, 5)
        let horaAtual = inicio
        while (horaAtual < fim) {
          if (
            !horariosOcupados.includes(
              horaAtual
            )
          ) {
            horariosGerados.push(
              horaAtual
            )
          }
          const [hora, minuto] =
            horaAtual
              .split(':')
              .map(Number)
          const minutosTotais =
            hora * 60 +
            minuto +
            60
          const novaHora =
            Math.floor(
              minutosTotais / 60
            )
          const novoMinuto =
            minutosTotais % 60
          if (novaHora >= 24) {
            break
          }
          horaAtual =
            String(
              novaHora
            ).padStart(2, '0') +
            ':' +
            String(
              novoMinuto
            ).padStart(2, '0')
        }
      }
    )
    const horariosUnicos = [
      ...new Set(
        horariosGerados
      )
    ].sort()
    const hoje =
      dataHojeLocal()
    let horariosFinais =
      horariosUnicos
    if (data === hoje) {
      const agora =
        new Date()
      const minutosAgora =
        agora.getHours() *
          60 +
        agora.getMinutes()
      horariosFinais =
        horariosUnicos.filter(
          hora => {
            const [h, m] =
              hora
                .split(':')
                .map(Number)
            const minutosHorario =
              h * 60 + m
            return (
              minutosHorario >
              minutosAgora
            )
          }
        )
    }
    setHorariosDisponiveis(
      horariosFinais
    )
    setCarregandoHorarios(
      false
    )
  }
  function abrirAgendamento(
    servico = ''
  ) {
    setServicoSelecionado(
      servico
    )
    setDataSelecionada('')
    setHorarioSelecionado('')
    setPagina('agendamento')
  }
  async function enviarWhatsApp(e) {
    e.preventDefault()
    if (!nomeCliente.trim()) {
      alert(
        'Digite seu nome.'
      )
      return
    }
    if (!servicoSelecionado) {
      alert(
        'Selecione um serviço.'
      )
      return
    }
    if (!dataSelecionada) {
      alert(
        'Selecione uma data.'
      )
      return
    }
    if (!horarioSelecionado) {
      alert(
        'Selecione um horário.'
      )
      return
    }
    const servico =
      servicos.find(
        item =>
          item.nome ===
          servicoSelecionado
      )
    if (!servico) {
      alert(
        'Não foi possível encontrar o serviço selecionado.'
      )
      return
    }
    const {
      data: agendamentoExistente,
      error: erroVerificacao
    } = await supabase
      .from('agendamentos')
      .select('id, status')
      .eq('data', dataSelecionada)
      .eq(
        'horario',
        horarioSelecionado
      )
      .neq(
        'status',
        'cancelado'
      )
      .limit(1)
    if (erroVerificacao) {
      console.error(
        'Erro ao verificar horário:',
        erroVerificacao
      )
      alert(
        'Não foi possível verificar o horário. Tente novamente.'
      )
      return
    }
    if (
      agendamentoExistente &&
      agendamentoExistente.length >
        0
    ) {
      alert(
        'Esse horário acabou de ser ocupado. Escolha outro horário.'
      )
      await buscarHorariosDisponiveis(
        dataSelecionada
      )
      return
    }
    const {
      data: novoAgendamento,
      error: erroAgendamento
    } = await supabase
      .from('agendamentos')
      .insert([
        {
          nome_cliente:
            nomeCliente.trim(),
          telefone:
            telefoneCliente.trim(),
          servico_id:
            String(
              servico.id
            ),
          data:
            dataSelecionada,
          horario:
            horarioSelecionado,
          status:
            'pendente'
        }
      ])
      .select()
      .single()
    if (erroAgendamento) {
      console.error(
        'Erro ao criar agendamento:',
        erroAgendamento
      )
      alert(
        'Não foi possível criar o agendamento: ' +
          erroAgendamento.message
      )
      return
    }
    console.log(
      'Agendamento criado:',
      novoAgendamento
    )
    const [
      ano,
      mes,
      dia
    ] =
      dataSelecionada.split(
        '-'
      )
    const dataFormatada =
      `${dia}/${mes}/${ano}`
    const mensagem =
      `Olá, Giovana! 💗\n\n` +
      `Gostaria de solicitar um agendamento.\n\n` +
      `Nome: ${nomeCliente}\n` +
      `Telefone: ${
        telefoneCliente ||
        'Não informado'
      }\n` +
      `Serviço: ${servicoSelecionado}\n` +
      `Data: ${dataFormatada}\n` +
      `Horário: ${horarioSelecionado}\n\n` +
      `Aguardo a confirmação. 😊`
    const url =
      `https://wa.me/5514988226412?text=${encodeURIComponent(
        mensagem
      )}`
    window.open(
      url,
      '_blank'
    )
    setNomeCliente('')
    setTelefoneCliente('')
    setDataSelecionada('')
    setHorarioSelecionado('')
  }
  async function abrirAreaAdmin() {
    setAdmin(true)
  }
  async function sairAdmin() {
    await supabase.auth.signOut()
    setAdminLogado(false)
    setAdmin(false)
  }
  if (admin) {
    if (!adminLogado) {
      return (
        <LoginAdmin
          onLogin={() =>
            setAdminLogado(
              true
            )
          }
        />
      )
    }
    return (
      <div>
        <Admin />
        <button
          onClick={
            sairAdmin
          }
          style={{
            position:
              'fixed',
            top: '20px',
            right: '20px',
            padding:
              '12px 18px',
            border: 'none',
            borderRadius:
              '20px',
            background:
              '#d88baa',
            color: 'white',
            cursor:
              'pointer',
            fontWeight:
              'bold',
            zIndex:
              10000
          }}
        >
          Sair
        </button>
      </div>
    )
  }
  const servicosDaCategoria =
    servicos.filter(
      servico =>
        servico.categoria ===
        categoria
    )
  return (
    <div className="site">
      <header className="header">
        <div className="logo">
          <div className="logo-circle">
            GF
          </div>
          <div>
            <strong>
              Giovana França
            </strong>
            <small>
              Estética & Cosmética
            </small>
          </div>
        </div>
        <nav>
          <button
            onClick={() =>
              setPagina(
                'inicio'
              )
            }
          >
            Início
          </button>
          <button
            onClick={() =>
              setPagina(
                'servicos'
              )
            }
          >
            Serviços
          </button>
          <button
            onClick={() =>
              abrirAgendamento()
            }
          >
            Agendamento
          </button>
        </nav>
      </header>
      {pagina ===
        'inicio' && (
        <main>
          <section className="hero">
            <div className="hero-text">
              <span className="tag">
                ESTÉTICA & COSMÉTICA
              </span>
              <h1>
                Seu momento de cuidado começa aqui.
              </h1>
              <p>
                Atendimento personalizado em Bauru,
                pensado para valorizar sua beleza e
                proporcionar uma experiência especial.
              </p>
              <button
                className="primary"
                onClick={() =>
                  setPagina(
                    'servicos'
                  )
                }
              >
                Conhecer serviços
              </button>
            </div>
            <div className="hero-card">
              <div className="circle">
                ✨
              </div>
              <h2>
                Giovana França
              </h2>
              <p>
                Beleza, cuidado e bem-estar.
              </p>
            </div>
          </section>
          <section className="about">
            <span className="tag">
              ATENDIMENTO PERSONALIZADO
            </span>
            <h2>
              Cuide de você.
            </h2>
            <p>
              Cada atendimento é realizado com carinho,
              atenção aos detalhes e foco em proporcionar
              uma experiência leve e especial.
            </p>
            <button
              className="primary"
              onClick={() =>
                abrirAgendamento()
              }
            >
              Agendar horário
            </button>
          </section>
        </main>
      )}
      {pagina ===
        'servicos' && (
        <main className="page">
          <span className="tag">
            SERVIÇOS
          </span>
          <h1>
            Escolha seu cuidado
          </h1>
          <div className="categories">
            {CATEGORIAS.map(
              nomeCategoria => (
                <button
                  key={
                    nomeCategoria
                  }
                  className={
                    categoria ===
                    nomeCategoria
                      ? 'category active'
                      : 'category'
                  }
                  onClick={() =>
                    setCategoria(
                      nomeCategoria
                    )
                  }
                >
                  {
                    nomeCategoria
                  }
                </button>
              )
            )}
          </div>
          {carregando ? (
            <p>
              Carregando serviços...
            </p>
          ) : servicosDaCategoria.length ===
            0 ? (
            <div
              style={{
                padding:
                  '30px',
                textAlign:
                  'center'
              }}
            >
              <p>
                Nenhum serviço disponível
                nesta categoria.
              </p>
            </div>
          ) : (
            <div className="services">
              {servicosDaCategoria.map(
                servico => (
                  <div
                    className="service-card"
                    key={
                      servico.id
                    }
                  >
                    {servico.foto_url ? (
                      <div
                        className="service-image"
                        style={{
                          padding:
                            0,
                          overflow:
                            'hidden'
                        }}
                      >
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
                            height:
                              '100%',
                            objectFit:
                              'cover',
                            display:
                              'block'
                          }}
                        />
                      </div>
                    ) : (
                      <div className="service-image">
                        <span>
                          ✨ Foto do procedimento
                        </span>
                      </div>
                    )}
                    <h2>
                      {
                        servico.nome
                      }
                    </h2>
                    <p>
                      {
                        servico.descricao
                      }
                    </p>
                    {servico.duracao && (
                      <small
                        style={{
                          display:
                            'block',
                          marginBottom:
                            '10px'
                        }}
                      >
                        ⏱️{' '}
                        {
                          servico.duracao
                        }{' '}
                        minutos
                      </small>
                    )}
                    <strong>
                      {formatarPreco(
                        servico.preco
                      )}
                    </strong>
                    <button
                      className="primary"
                      onClick={() =>
                        abrirAgendamento(
                          servico.nome
                        )
                      }
                    >
                      Agendar
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </main>
      )}
      {pagina ===
        'agendamento' && (
        <main className="page booking">
          <span className="tag">
            AGENDAMENTO
          </span>
          <h1>
            Agende seu horário
          </h1>
          <p>
            Escolha um horário disponível
            para seu atendimento.
          </p>
          <form
            onSubmit={
              enviarWhatsApp
            }
          >
            <label>
              Seu nome
            </label>
            <input
              type="text"
              value={
                nomeCliente
              }
              onChange={e =>
                setNomeCliente(
                  e.target.value
                )
              }
              placeholder="Digite seu nome"
              required
            />
            <label>
              Seu telefone
            </label>
            <input
              type="tel"
              value={
                telefoneCliente
              }
              onChange={e =>
                setTelefoneCliente(
                  e.target.value
                )
              }
              placeholder="(14) 99999-9999"
            />
            <label>
              Serviço
            </label>
            <select
              value={
                servicoSelecionado
              }
              onChange={e =>
                setServicoSelecionado(
                  e.target.value
                )
              }
              required
            >
              <option value="">
                Selecione um serviço
              </option>
              {CATEGORIAS.map(
                nomeCategoria => {
                  const servicosCategoria =
                    servicos.filter(
                      servico =>
                        servico.categoria ===
                        nomeCategoria
                    )
                  if (
                    servicosCategoria.length ===
                    0
                  ) {
                    return null
                  }
                  return (
                    <optgroup
                      label={
                        nomeCategoria
                      }
                      key={
                        nomeCategoria
                      }
                    >
                      {servicosCategoria.map(
                        servico => (
                          <option
                            key={
                              servico.id
                            }
                            value={
                              servico.nome
                            }
                          >
                            {
                              servico.nome
                            }
                          </option>
                        )
                      )}
                    </optgroup>
                  )
                }
              )}
            </select>
            <label>
              Data desejada
            </label>
            <input
              type="date"
              value={
                dataSelecionada
              }
              min={
                dataHojeLocal()
              }
              onChange={e =>
                setDataSelecionada(
                  e.target.value
                )
              }
              required
            />
            {dataSelecionada && (
              <div
                style={{
                  marginTop:
                    '15px'
                }}
              >
                <label>
                  Horários disponíveis
                </label>
                {carregandoHorarios ? (
                  <div
                    style={{
                      padding:
                        '15px',
                      borderRadius:
                        '15px',
                      background:
                        '#fafafa',
                      marginTop:
                        '10px'
                    }}
                  >
                    🔄 Buscando horários...
                  </div>
                ) : horariosDisponiveis.length ===
                  0 ? (
                  <div
                    style={{
                      padding:
                        '18px',
                      borderRadius:
                        '15px',
                      background:
                        '#fff5f7',
                      border:
                        '1px solid #f0d5dc',
                      marginTop:
                        '10px'
                    }}
                  >
                    <strong>
                      😔 Nenhum horário disponível.
                    </strong>
                    <p
                      style={{
                        marginBottom:
                          0
                      }}
                    >
                      Escolha outra data
                      ou aguarde a abertura
                      de novos horários.
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      display:
                        'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(95px, 1fr))',
                      gap:
                        '10px',
                      marginTop:
                        '10px'
                    }}
                  >
                    {horariosDisponiveis.map(
                      horario => (
                        <button
                          key={
                            horario
                          }
                          type="button"
                          onClick={() =>
                            setHorarioSelecionado(
                              horario
                            )
                          }
                          style={{
                            padding:
                              '14px 10px',
                            borderRadius:
                              '14px',
                            border:
                              horarioSelecionado ===
                              horario
                                ? '2px solid #d88baa'
                                : '1px solid #ead6dc',
                            background:
                              horarioSelecionado ===
                              horario
                                ? '#d88baa'
                                : '#fff',
                            color:
                              horarioSelecionado ===
                              horario
                                ? '#fff'
                                : '#555',
                            cursor:
                              'pointer',
                            fontWeight:
                              'bold',
                            fontSize:
                              '16px'
                          }}
                        >
                          {
                            horario
                          }
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
            {horarioSelecionado && (
              <div
                style={{
                  marginTop:
                    '18px',
                  padding:
                    '15px',
                  borderRadius:
                    '15px',
                  background:
                    '#f8edf1'
                }}
              >
                ✓ Horário selecionado:
                <strong
                  style={{
                    marginLeft:
                      '5px'
                  }}
                >
                  {
                    horarioSelecionado
                  }
                </strong>
              </div>
            )}
            <button
              className="primary"
              type="submit"
              disabled={
                !horarioSelecionado
              }
              style={{
                marginTop:
                  '20px',
                opacity:
                  horarioSelecionado
                    ? 1
                    : 0.5,
                cursor:
                  horarioSelecionado
                    ? 'pointer'
                    : 'not-allowed'
              }}
            >
              Confirmar e continuar pelo WhatsApp
            </button>
          </form>
        </main>
      )}
      <footer>
        <strong>
          Giovana França
        </strong>
        <p>
          Estética & Cosmética • Bauru
        </p>
        <p>
          Instagram:
          @giovanafrancaestetica
        </p>
        <button
          onClick={
            abrirAreaAdmin
          }
          style={{
            marginTop:
              '15px',
            padding:
              '10px 18px',
            border:
              '1px solid #d88baa',
            borderRadius:
              '20px',
            background:
              'transparent',
            color:
              '#d88baa',
            cursor:
              'pointer'
          }}
        >
          Área Administrativa
        </button>
      </footer>
    </div>
  )
}
export default App