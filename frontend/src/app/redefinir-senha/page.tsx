import { redefinirSenha } from '@/app/auth/actions'
import AuthShell from '@/components/auth/AuthShell'
import PasswordField from '@/components/auth/PasswordField'

export default async function RedefinirSenhaPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>
}) {
    const params = await searchParams
    return (
        <AuthShell
            title="Nova senha"
            subtitle="Mínimo de 8 caracteres, com letras e números."
            back="/login"
            backLabel="Voltar para o login"
            tagline={<>Crie uma nova senha para a GP<span style={{ color: '#9fd300', fontWeight: 800 }}>Obras</span></>}
            side={
                <p style={{ margin: 0, fontSize: 40, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>
                    Quase lá. <span style={{ color: '#9fd300' }}>Crie a nova senha.</span>
                </p>
            }
        >
            {params?.error && (
                <div role="alert" style={{ padding: '12px 14px', borderRadius: 12, background: '#FEE2E2', color: '#B91C1C', fontSize: 14, fontWeight: 700 }}>
                    {params.error}
                </div>
            )}
            <form action={redefinirSenha} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="gp-fld">
                    <label htmlFor="password" className="gp-lb">Nova senha</label>
                    <PasswordField autoComplete="new-password" />
                </div>
                <div className="gp-fld">
                    <label htmlFor="confirm_password" className="gp-lb">Confirmar nova senha</label>
                    <PasswordField id="confirm_password" name="confirm_password" autoComplete="new-password" />
                </div>
                <button type="submit" className="gp-btn gp-bp" style={{ minHeight: 54, fontSize: 16 }}>
                    Salvar nova senha
                </button>
            </form>
        </AuthShell>
    )
}
