import type { ReactNode } from 'react'
import { Dialog, DialogContent } from '@/components/ui/dialog'

export type LegalKind = 'terms' | 'privacy'

/** Identificação do responsável: configure VITE_CONTROLLER_NAME e VITE_CONTACT_EMAIL no build. */
const NAME = (import.meta.env.VITE_CONTROLLER_NAME as string | undefined) || 'o responsável pelo LifeOS'
const EMAIL = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) || ''
const contact = EMAIL ? <a className="text-primary underline" href={`mailto:${EMAIL}`}>{EMAIL}</a> : 'o canal de contato indicado no site'
const UPDATED = '25 de dezembro de 2026'

const H = ({ children }: { children: ReactNode }) => <h3 className="mb-1 mt-4 text-sm font-semibold text-foreground">{children}</h3>

function Terms() {
  return (
    <>
      <p>Última atualização: {UPDATED}. Ao criar uma conta ou usar o LifeOS, você concorda com estes termos.</p>
      <H>1. O que é o LifeOS</H>
      <p>Aplicativo de planejamento pessoal para cadastrar objetivos, organizá-los em categorias e acompanhar prazos e progresso, com sincronização entre aparelhos.</p>
      <H>2. Sua conta</H>
      <p>Você é responsável por manter sua senha em sigilo e pelas atividades feitas na sua conta. Informe um e-mail válido e mantenha-o atualizado. O uso é destinado a maiores de 18 anos, ou a menores com autorização dos responsáveis.</p>
      <H>3. Seu conteúdo</H>
      <p>Os objetivos e anotações que você cadastra são seus. {NAME} não os usa para outros fins além de prestar o serviço, e você pode exportá-los ou excluí-los a qualquer momento em <b>Conta</b>.</p>
      <H>4. Uso adequado</H>
      <p>Não use o serviço para fins ilícitos, para tentar acessar dados de outras pessoas ou para prejudicar o funcionamento do aplicativo.</p>
      <H>5. Disponibilidade e responsabilidade</H>
      <p>Trabalhamos para manter o serviço disponível e os dados seguros, mas ele é oferecido “como está”, sem garantia de funcionamento ininterrupto. Recomendamos exportar um backup de tempos em tempos. Na extensão permitida pela lei, não respondemos por perdas indiretas decorrentes do uso ou da indisponibilidade do serviço.</p>
      <H>6. Encerramento</H>
      <p>Você pode excluir sua conta quando quiser. Podemos suspender contas que violem estes termos.</p>
      <H>7. Alterações</H>
      <p>Podemos atualizar estes termos; mudanças relevantes serão avisadas no aplicativo. Continuar usando após a atualização significa concordância.</p>
      <H>8. Contato e foro</H>
      <p>Dúvidas: {contact}. Estes termos seguem a lei brasileira, e fica eleito o foro do domicílio do consumidor para resolver eventuais conflitos.</p>
    </>
  )
}

function Privacy() {
  return (
    <>
      <p>Última atualização: {UPDATED}. Esta política explica como {NAME} (“controlador”) trata seus dados pessoais, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).</p>
      <H>1. Dados que tratamos</H>
      <ul className="list-disc space-y-1 pl-5">
        <li><b>Conta:</b> e-mail e senha (a senha é armazenada de forma criptografada, nunca em texto).</li>
        <li><b>Conteúdo que você cadastra:</b> planejamentos, categorias, objetivos, prazos, tarefas, recompensas e anotações.</li>
        <li><b>Técnicos:</b> dados de sessão necessários para manter você conectado e registros de acesso do provedor.</li>
      </ul>
      <H>2. Para que usamos</H>
      <p>Apenas para criar sua conta, autenticar você, guardar e sincronizar seus objetivos entre aparelhos e enviar e-mails do próprio serviço (confirmação de e-mail e redefinição de senha). Não vendemos seus dados nem os usamos para publicidade.</p>
      <H>3. Base legal</H>
      <p>Execução do contrato de uso do aplicativo (art. 7º, V) e seu consentimento ao criar a conta (art. 7º, I), quando aplicável.</p>
      <H>4. Com quem compartilhamos</H>
      <p>Usamos o <b>Supabase</b> (banco de dados e autenticação) e a <b>GitHub Pages</b> (hospedagem do site) como operadores, que podem processar dados em servidores fora do Brasil. Nesses casos, a transferência internacional ocorre para viabilizar o serviço, com salvaguardas contratuais dos provedores. Não compartilhamos seus dados com terceiros para outros fins.</p>
      <H>5. Armazenamento no seu aparelho</H>
      <p>O app guarda uma cópia dos seus dados e preferências (como tema escuro) no armazenamento local do navegador, para funcionar mais rápido e offline. Não usamos cookies de publicidade ou rastreamento.</p>
      <H>6. Por quanto tempo</H>
      <p>Mantemos seus dados enquanto sua conta existir. Ao excluir a conta, o login e todos os seus objetivos são apagados dos nossos servidores.</p>
      <H>7. Seus direitos</H>
      <p>Você pode, a qualquer momento: confirmar que tratamos seus dados, acessá-los, corrigi-los, exportá-los (em <b>Conta</b>: JSON ou planilha CSV), excluí-los (<b>Conta → Excluir minha conta</b>), pedir informações sobre o tratamento e revogar o consentimento. Para outros pedidos, fale com {contact}.</p>
      <H>8. Segurança</H>
      <p>Cada conta só acessa as próprias linhas do banco (controle de acesso por usuário) e a comunicação é criptografada (HTTPS). Nenhum sistema é totalmente imune a falhas; em caso de incidente relevante, avisaremos você e a Autoridade Nacional de Proteção de Dados conforme a lei.</p>
      <H>9. Contato do encarregado</H>
      <p>{contact}.</p>
    </>
  )
}

/** Diálogo com Termos de Uso ou Política de Privacidade. */
export function LegalDialog({ kind, onClose }: { kind: LegalKind | null; onClose: () => void }) {
  return (
    <Dialog open={kind !== null} onOpenChange={(o) => !o && onClose()}>
      {kind && (
        <DialogContent title={kind === 'terms' ? 'Termos de Uso' : 'Política de Privacidade'} description="LifeOS">
          <div className="space-y-2 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-muted-foreground">
            {kind === 'terms' ? <Terms /> : <Privacy />}
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
