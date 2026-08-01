import React from 'react'
import FormularioShell from '@/components/FormularioShell'
import { getEmpresaById } from '@/app/backend/modules/empresas/empresas.service'

export default async function page() {
  const empresaId = "160e120f-709c-4c80-9637-6d995878bd2c"
  const empresa = await getEmpresaById(empresaId)

  return (
    <FormularioShell
        usuario={{
            rol: 'EMPRESA',
            empresaId,
            empresaNombre: empresa?.nombre,
        }}
    />
  )
}
