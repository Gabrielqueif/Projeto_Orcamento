import { esqueciSenha } from '@/app/auth/actions'
import AuthShell from '@/components/auth/AuthShell'

export default async function EsqueciSenhaPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>
}) {
    const params = await searchParams
    return (
        <AuthShell
            title="Esqueci minha senha"
            subtitle="Informe o e-mail da conta e enviaremos um link para criar uma nova senha."
            back="/login"
            backLabel="Voltar para o login"
            tagline={<>Recupere o acesso à GP<span style={{ color: '#9fd300', fontWeight: 800 }}>Obras</span></>}
            side={
                <p style={{ margin: 0, fontSize: 40, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>
                    Perdeu a senha? <span style={{ color: '#9fd300' }}>Sem problema.</span>
                </p>
            }
        >
            {params?.error && (
                <div role="alert" style={{ padding: '12px 14px', borderRadius: 12, background: '#FEE2E2', color: '#B91C1C', fontSize: 14, fontWeight: 700 }}>
                    {params.error}
                </div>
            )}
            <form action={esqueciSenha} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="gp-fld">
                    <label htmlFor="email" className="gp-lb">E-mail</label>
                    <input id="email" name="email" type="email" required className="gp-in" autoComplete="email" inputMode="email" placeholder="voce@empresa.com.br" />
                </div>
                <button type="submit" className="gp-btn gp-bp" style={{ minHeight: 54, fontSize: 16 }}>
                    Enviar link
                </button>
            </form>
        </AuthShell>
    )
}
