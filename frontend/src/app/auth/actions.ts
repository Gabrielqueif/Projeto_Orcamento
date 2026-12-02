'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { createClient } from '@/utils/supabase/server'

/** Destino pós-login vindo do formulário: só caminhos internos (evita open redirect). */
function destinoSeguro(valor: FormDataEntryValue | null): string {
    const next = typeof valor === 'string' ? valor : ''
    return next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : '/'
}

export async function login(formData: FormData) {
    const supabase = await createClient()

    // Type-casting here for convenience
    // In a production application, you should validate the inputs
    const data = {
        email: formData.get('email') as string,
        password: formData.get('password') as string,
    }

    const { error } = await supabase.auth.signInWithPassword(data)

    if (error) {
        const next = destinoSeguro(formData.get('next'))
        const volta = next === '/' ? '' : `&next=${encodeURIComponent(next)}`
        redirect(`/login?error=${encodeURIComponent('E-mail ou senha inválidos.')}${volta}`)
    }

    revalidatePath('/', 'layout')
    redirect(destinoSeguro(formData.get('next')))
}

export type SignupState = {
    error?: string
    // Devolvidos junto com o erro porque o React limpa o formulário após a action.
    values?: { username: string; email: string; accountType: string }
}

// Nome de exibição: aceita letras (com acento), números, espaço e . _ - '
const USERNAME_REGEX = /^[\p{L}\p{N}][\p{L}\p{N} ._'-]{1,58}[\p{L}\p{N}.]$/u
const ACCOUNT_TYPES = ['individual', 'company']
const PASSWORD_MIN_LENGTH = 8
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const MSG_SENHA_FRACA = `A senha deve ter no mínimo ${PASSWORD_MIN_LENGTH} caracteres, com letras e números.`

function senhaForte(password: string): boolean {
    return password.length >= PASSWORD_MIN_LENGTH && /[a-zA-Z]/.test(password) && /\d/.test(password)
}

function validateSignup(formData: FormData): { error: string } | {
    email: string
    password: string
    username: string
    accountType: string
} {
    const email = String(formData.get('email') ?? '').trim().toLowerCase()
    const confirmEmail = String(formData.get('confirm_email') ?? '').trim().toLowerCase()
    const password = String(formData.get('password') ?? '')
    const confirmPassword = String(formData.get('confirm_password') ?? '')
    const username = String(formData.get('username') ?? '').trim()
    const accountType = String(formData.get('account_type') ?? '')

    if (!email || !confirmEmail || !password || !confirmPassword || !username || !accountType) {
        return { error: 'Preencha todos os campos.' }
    }
    if (!ACCOUNT_TYPES.includes(accountType)) {
        return { error: 'Tipo de conta inválido.' }
    }
    if (!USERNAME_REGEX.test(username)) {
        return { error: 'O nome deve ter de 3 a 60 caracteres, usando letras, números, espaço, ponto, hífen, apóstrofo ou sublinhado.' }
    }
    if (!EMAIL_REGEX.test(email)) {
        return { error: 'Informe um e-mail válido.' }
    }
    if (email !== confirmEmail) {
        return { error: 'Os e-mails não coincidem.' }
    }
    if (!senhaForte(password)) {
        return { error: MSG_SENHA_FRACA }
    }
    if (password !== confirmPassword) {
        return { error: 'As senhas não coincidem.' }
    }

    return { email, password, username, accountType }
}

export async function signup(_prevState: SignupState, formData: FormData): Promise<SignupState> {
    const parsed = validateSignup(formData)
    if ('error' in parsed) {
        const accountType = String(formData.get('account_type') ?? 'individual')
        return {
            error: parsed.error,
            values: {
                username: String(formData.get('username') ?? '').trim(),
                email: String(formData.get('email') ?? '').trim(),
                accountType: ACCOUNT_TYPES.includes(accountType) ? accountType : 'individual',
            },
        }
    }

    const supabase = await createClient()

    const { data, error } = await supabase.auth.signUp({
        email: parsed.email,
        password: parsed.password,
        options: {
            data: {
                username: parsed.username,
                account_type: parsed.accountType,
            }
        }
    })

    if (error) {
        console.error('Signup Error:', error)
        return {
            error: 'Não foi possível criar a conta. Verifique os dados e tente novamente.',
            values: { username: parsed.username, email: parsed.email, accountType: parsed.accountType },
        }
    }

    revalidatePath('/', 'layout')

    // Com a confirmação de e-mail desativada o Supabase já devolve a sessão.
    const next = destinoSeguro(formData.get('next'))
    if (data.session) {
        redirect(next)
    }
    const volta = next === '/' ? '' : `&next=${encodeURIComponent(next)}`
    redirect(`/login?message=${encodeURIComponent('Conta criada. Faça login para continuar.')}${volta}`)
}

export async function logout() {
    const supabase = await createClient()

    // Sign out on the server - this clears the cookies securely
    const { error } = await supabase.auth.signOut()

    if (error) {
        console.error('Logout error:', error)
    }

    revalidatePath('/', 'layout')
    redirect('/login')
}

/** Pede o e-mail de redefinição. A resposta é a mesma exista ou não a conta (não revela cadastros). */
export async function esqueciSenha(formData: FormData) {
    const email = String(formData.get('email') ?? '').trim().toLowerCase()
    if (!EMAIL_REGEX.test(email)) {
        redirect(`/esqueci-senha?error=${encodeURIComponent('Informe um e-mail válido.')}`)
    }

    const h = await headers()
    const origin = h.get('origin') ?? `https://${h.get('x-forwarded-host') ?? h.get('host')}`
    const supabase = await createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=/redefinir-senha`,
    })
    if (error) console.error('Reset password error:', error)

    redirect(
        `/login?message=${encodeURIComponent('Se o e-mail estiver cadastrado, enviamos um link para redefinir a senha.')}`
    )
}

/** Define a nova senha da sessão aberta pelo link do e-mail (/auth/callback). */
export async function redefinirSenha(formData: FormData) {
    const password = String(formData.get('password') ?? '')
    const confirm = String(formData.get('confirm_password') ?? '')
    const volta = (msg: string) => redirect(`/redefinir-senha?error=${encodeURIComponent(msg)}`)

    if (!senhaForte(password)) volta(MSG_SENHA_FRACA)
    if (password !== confirm) volta('As senhas não coincidem.')

    const supabase = await createClient()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
        console.error('Update password error:', error)
        volta('Não foi possível redefinir a senha. Peça um novo link e tente de novo.')
    }

    revalidatePath('/', 'layout')
    redirect(`/login?message=${encodeURIComponent('Senha redefinida. Entre com a nova senha.')}`)
}
