/** @jest-environment node */
import { esqueciSenha, redefinirSenha } from '@/app/auth/actions'

const resetPasswordForEmail = jest.fn().mockResolvedValue({ error: null })
const updateUser = jest.fn().mockResolvedValue({ error: null })

jest.mock('@/utils/supabase/server', () => ({
    createClient: async () => ({ auth: { resetPasswordForEmail, updateUser } }),
}))
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }))
jest.mock('next/headers', () => ({
    headers: async () => new Headers({ origin: 'https://app.gpobras.com.br' }),
}))
// redirect() do Next interrompe a execução lançando; o mock faz o mesmo e expõe o destino.
jest.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`REDIRECT:${url}`)
    },
}))

function form(campos: Record<string, string>) {
    const f = new FormData()
    Object.entries(campos).forEach(([k, v]) => f.set(k, v))
    return f
}

beforeEach(() => jest.clearAllMocks())

describe('esqueciSenha', () => {
    it('envia o link com callback no domínio de origem e responde de forma neutra', async () => {
        await expect(esqueciSenha(form({ email: ' Fulano@Empresa.com ' }))).rejects.toThrow(/REDIRECT:\/login\?message=/)
        expect(resetPasswordForEmail).toHaveBeenCalledWith('fulano@empresa.com', {
            redirectTo: 'https://app.gpobras.com.br/auth/callback?next=/redefinir-senha',
        })
    })

    it('rejeita e-mail inválido sem chamar o Supabase', async () => {
        await expect(esqueciSenha(form({ email: 'abc' }))).rejects.toThrow(/REDIRECT:\/esqueci-senha\?error=/)
        expect(resetPasswordForEmail).not.toHaveBeenCalled()
    })
})

describe('redefinirSenha', () => {
    it('recusa senha fraca ou diferente da confirmação', async () => {
        await expect(redefinirSenha(form({ password: 'abc', confirm_password: 'abc' }))).rejects.toThrow(/REDIRECT:\/redefinir-senha\?error=/)
        await expect(redefinirSenha(form({ password: 'senha1234', confirm_password: 'outra1234' }))).rejects.toThrow(/REDIRECT:\/redefinir-senha\?error=/)
        expect(updateUser).not.toHaveBeenCalled()
    })

    it('atualiza a senha e volta ao login', async () => {
        await expect(redefinirSenha(form({ password: 'senha1234', confirm_password: 'senha1234' }))).rejects.toThrow(/REDIRECT:\/login\?message=/)
        expect(updateUser).toHaveBeenCalledWith({ password: 'senha1234' })
    })
})
