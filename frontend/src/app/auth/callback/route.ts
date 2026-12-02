import { NextResponse, type NextRequest } from 'next/server'

import { createClient } from '@/utils/supabase/server'

// Só a tela de redefinição é destino válido: evita open redirect pelo parâmetro `next`.
const DESTINOS = ['/redefinir-senha']

/** Troca o código do link do e-mail por uma sessão e segue para a tela de nova senha. */
export async function GET(request: NextRequest) {
    const { searchParams, origin } = request.nextUrl
    const code = searchParams.get('code')
    const next = searchParams.get('next') ?? ''
    const destino = DESTINOS.includes(next) ? next : '/'

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) return NextResponse.redirect(`${origin}${destino}`)
    }

    const msg = encodeURIComponent('Link inválido ou expirado. Peça um novo.')
    return NextResponse.redirect(`${origin}/esqueci-senha?error=${msg}`)
}
