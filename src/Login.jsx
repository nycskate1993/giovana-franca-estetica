import { useState } from 'react'
import { supabase } from './supabase'

function Login({ onLogin, onVoltar }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function entrar(e) {
    e.preventDefault()

    if (!email || !senha) {
      alert('Digite seu e-mail e sua senha.')
      return
    }

    setCarregando(true)

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password: senha
      })

    if (error) {
      console.error(error)

      alert(
        'E-mail ou senha incorretos.'
      )

      setCarregando(false)
      return
    }

    console.log('Usuário conectado:', data.user)

    setCarregando(false)

    onLogin()
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: '#fff7fa'
      }}
    >

      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          background: 'white',
          padding: '35px',
          borderRadius: '25px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.08)'
        }}
      >

        <div
          style={{
            textAlign: 'center',
            marginBottom: '30px'
          }}
        >

          <div
            style={{
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              margin: '0 auto 15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#d88baa',
              color: 'white',
              fontSize: '24px',
              fontWeight: 'bold'
            }}
          >
            GF
          </div>

          <h1>
            Área Administrativa
          </h1>

          <p>
            Entre para gerenciar os serviços
          </p>

        </div>

        <form onSubmit={entrar}>

          <label>
            E-mail
          </label>

          <input
            type="email"
            placeholder="Digite seu e-mail"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            required
          />

          <label>
            Senha
          </label>

          <input
            type="password"
            placeholder="Digite sua senha"
            value={senha}
            onChange={(e) =>
              setSenha(e.target.value)
            }
            required
          />

          <button
            type="submit"
            className="primary"
            disabled={carregando}
            style={{
              width: '100%',
              marginTop: '20px'
            }}
          >
            {carregando
              ? 'Entrando...'
              : 'Entrar'}
          </button>

        </form>

        <button
          onClick={onVoltar}
          style={{
            width: '100%',
            marginTop: '15px',
            padding: '12px',
            border: 'none',
            background: 'transparent',
            color: '#d88baa',
            cursor: 'pointer'
          }}
        >
          ← Voltar para o site
        </button>

      </div>

    </div>
  )
}

export default Login