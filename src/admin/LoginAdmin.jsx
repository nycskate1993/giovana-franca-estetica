import { useState } from 'react'
import { supabase } from '../supabase'
function LoginAdmin({ onLogin }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] =
    useState(false)
  const [erro, setErro] = useState('')
  async function entrar(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha
      })
    setCarregando(false)
    if (error) {
      console.error(
        'Erro no login:',
        error
      )
      setErro(
        'E-mail ou senha incorretos.'
      )
      return
    }
    if (!data?.user) {
      setErro(
        'Não foi possível identificar o usuário.'
      )
      return
    }
    onLogin()
  }
  return (
    <div
      style={{
        minHeight:
          '100vh',
        display:
          'flex',
        alignItems:
          'center',
        justifyContent:
          'center',
        padding:
          '20px',
        background:
          'linear-gradient(135deg, #fff5f7, #f8e8ee)'
      }}
    >
      <div
        style={{
          width:
            '100%',
          maxWidth:
            '420px',
          background:
            '#fff',
          borderRadius:
            '25px',
          padding:
            '35px',
          boxSizing:
            'border-box',
          boxShadow:
            '0 15px 50px rgba(0,0,0,0.10)'
        }}
      >
        <div
          style={{
            textAlign:
              'center',
            marginBottom:
              '30px'
          }}
        >
          <div
            style={{
              width:
                '70px',
              height:
                '70px',
              borderRadius:
                '50%',
              margin:
                '0 auto 15px',
              display:
                'flex',
              alignItems:
                'center',
              justifyContent:
                'center',
              background:
                '#d88baa',
              color:
                '#fff',
              fontSize:
                '24px',
              fontWeight:
                'bold'
            }}
          >
            GF
          </div>
          <span
            style={{
              fontSize:
                '12px',
              letterSpacing:
                '2px',
              color:
                '#d88baa',
              fontWeight:
                'bold'
            }}
          >
            ÁREA ADMINISTRATIVA
          </span>
          <h1
            style={{
              margin:
                '8px 0 5px',
              color:
                '#333'
            }}
          >
            Giovana França
          </h1>
          <p
            style={{
              margin:
                0,
              color:
                '#777'
            }}
          >
            Entre para administrar
            seu espaço.
          </p>
        </div>
        <form
          onSubmit={
            entrar
          }
        >
          <label
            style={{
              display:
                'block',
              marginBottom:
                '8px',
              fontWeight:
                'bold',
              color:
                '#444'
            }}
          >
            E-mail
          </label>
          <input
            type="email"
            value={
              email
            }
            onChange={e =>
              setEmail(
                e.target.value
              )
            }
            placeholder="Digite seu e-mail"
            autoComplete="email"
            required
            style={{
              width:
                '100%',
              boxSizing:
                'border-box',
              padding:
                '14px',
              borderRadius:
                '12px',
              border:
                '1px solid #ddd',
              marginBottom:
                '18px',
              fontSize:
                '16px'
            }}
          />
          <label
            style={{
              display:
                'block',
              marginBottom:
                '8px',
              fontWeight:
                'bold',
              color:
                '#444'
            }}
          >
            Senha
          </label>
          <input
            type="password"
            value={
              senha
            }
            onChange={e =>
              setSenha(
                e.target.value
              )
            }
            placeholder="Digite sua senha"
            autoComplete="current-password"
            required
            style={{
              width:
                '100%',
              boxSizing:
                'border-box',
              padding:
                '14px',
              borderRadius:
                '12px',
              border:
                '1px solid #ddd',
              marginBottom:
                '18px',
              fontSize:
                '16px'
            }}
          />
          {erro && (
            <div
              style={{
                padding:
                  '12px',
                borderRadius:
                  '12px',
                background:
                  '#fff0f0',
                color:
                  '#b44',
                marginBottom:
                  '18px',
                fontSize:
                  '14px'
              }}
            >
              ❌ {erro}
            </div>
          )}
          <button
            type="submit"
            disabled={
              carregando
            }
            style={{
              width:
                '100%',
              padding:
                '15px',
              border:
                'none',
              borderRadius:
                '25px',
              background:
                '#d88baa',
              color:
                '#fff',
              cursor:
                carregando
                  ? 'not-allowed'
                  : 'pointer',
              fontWeight:
                'bold',
              fontSize:
                '16px',
              opacity:
                carregando
                  ? 0.7
                  : 1
            }}
          >
            {carregando
              ? 'Entrando...'
              : 'Entrar no painel'}
          </button>
        </form>
      </div>
    </div>
  )
}
export default LoginAdmin