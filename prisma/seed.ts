import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 A semear dados de exemplo...");

  // Limpar dados existentes
  await prisma.expenseDocument.deleteMany();
  await prisma.feePayment.deleteMany();
  await prisma.fee.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.unitFeeValue.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.resident.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.condominium.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // ============================================
  // UTILIZADOR FREE
  // ============================================

  const hashedPassword = await bcrypt.hash("123456", 12);
  const user = await prisma.user.create({
    data: {
      name: "Admin Teste",
      email: "admin@condomanager.pt",
      password: hashedPassword,
      plan: "FREE",
    },
  });
  console.log("✅ Utilizador FREE criado: admin@condomanager.pt / 123456");

  // ============================================
  // UTILIZADOR PRO
  // ============================================

  const proPwd = await bcrypt.hash("123456", 12);
  const proUser = await prisma.user.create({
    data: {
      name: "Admin Pro",
      email: "pro@condomanager.pt",
      password: proPwd,
      plan: "PRO",
      billingCycle: "ANNUAL",
      planExpiresAt: new Date(new Date().getFullYear() + 1, 0, 1),
    },
  });
  console.log("✅ Utilizador PRO criado: pro@condomanager.pt / 123456");

  const now = new Date();
  const currentYear = now.getFullYear();
  const prevYear = currentYear - 1;

  // ============================================
  // DADOS FREE — Edifício Solar do Tejo
  // Limites: 2 frações, 2 condóminos, 3 fornecedores,
  //          5 despesas/mês, 3 meses histórico,
  //          só ordinárias, sem recorrentes
  // ============================================

  const condominium = await prisma.condominium.create({
    data: {
      name: "Edifício Solar do Tejo",
      address: "Rua do Sol ao Rato, 42, 1250-260 Lisboa",
      fiscalNumber: "501234567",
      totalPermilage: 1000,
      userId: user.id,
    },
  });
  console.log("✅ Condomínio criado:", condominium.name);

  // Condóminos FREE (max 2)
  const residents = await Promise.all([
    prisma.resident.create({
      data: {
        name: "Ana Silva",
        email: "ana.silva@email.pt",
        phone: "+351 912 345 678",
        notes: "Moradora desde 2018",
        condominiumId: condominium.id,
      },
    }),
    prisma.resident.create({
      data: {
        name: "Carlos Mendes",
        email: "carlos.mendes@email.pt",
        phone: "+351 923 456 789",
        condominiumId: condominium.id,
      },
    }),
  ]);
  console.log(`✅ ${residents.length} condóminos criados`);

  // Frações FREE (max 2)
  const units = await Promise.all([
    prisma.unit.create({
      data: {
        designation: "1º Esq",
        floor: "1",
        permilage: 500,
        condominiumId: condominium.id,
        residentId: residents[0].id,
      },
    }),
    prisma.unit.create({
      data: {
        designation: "1º Dto",
        floor: "1",
        permilage: 500,
        condominiumId: condominium.id,
        residentId: residents[1].id,
      },
    }),
  ]);
  console.log(`✅ ${units.length} frações criadas`);

  // Valores de cota mensal FREE
  const feeValueData = [
    { unitId: units[0].id, year: currentYear, amount: 45.0 },
    { unitId: units[1].id, year: currentYear, amount: 45.0 },
  ];
  const feeValueDataPrev = [
    { unitId: units[0].id, year: prevYear, amount: 42.0 },
    { unitId: units[1].id, year: prevYear, amount: 42.0 },
  ];

  for (const fv of [...feeValueData, ...feeValueDataPrev]) {
    await prisma.unitFeeValue.create({ data: fv });
  }
  console.log("✅ Valores de cota mensal definidos para", prevYear, "e", currentYear);

  // Fornecedores FREE (max 3)
  const suppliers = await Promise.all([
    prisma.supplier.create({
      data: {
        name: "LimpaTudo, Lda.",
        service: "Limpeza",
        phone: "+351 210 123 456",
        email: "geral@limpatudo.pt",
        fiscalNumber: "502345678",
        notes: "Contrato mensal de limpeza das áreas comuns",
        condominiumId: condominium.id,
      },
    }),
    prisma.supplier.create({
      data: {
        name: "Elevadores Otis",
        service: "Elevadores",
        phone: "+351 210 234 567",
        email: "assistencia@otis.pt",
        fiscalNumber: "503456789",
        condominiumId: condominium.id,
      },
    }),
    prisma.supplier.create({
      data: {
        name: "Seguros Fidelidade",
        service: "Seguro do edifício",
        phone: "+351 808 200 345",
        email: "condominios@fidelidade.pt",
        fiscalNumber: "504567890",
        condominiumId: condominium.id,
      },
    }),
  ]);
  console.log(`✅ ${suppliers.length} fornecedores criados`);

  // Cotas ordinárias FREE (últimos 3 meses — dataHistoryMonths=3)
  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
  ];

  for (let i = 2; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const feeYear = month.getFullYear();
    const valuesForYear = feeYear === currentYear ? feeValueData : feeValueDataPrev;
    const totalAmount = valuesForYear.reduce((sum, fv) => sum + fv.amount, 0);

    const fee = await prisma.fee.create({
      data: {
        type: "ORDINARY",
        description: `Cota de ${monthNames[month.getMonth()]} ${month.getFullYear()}`,
        totalAmount,
        dueDate: new Date(month.getFullYear(), month.getMonth(), 8),
        condominiumId: condominium.id,
      },
    });

    for (const unit of units) {
      const feeValue = valuesForYear.find((fv) => fv.unitId === unit.id);
      const dueAmount = feeValue ? feeValue.amount : 0;

      let status: "PAID" | "PENDING" | "OVERDUE" = "PENDING";
      let paidAt: Date | null = null;
      let amount = 0;

      if (i > 0) {
        const random = Math.random();
        if (random > 0.2) {
          status = "PAID";
          paidAt = new Date(month.getFullYear(), month.getMonth(), Math.floor(Math.random() * 15) + 1);
          amount = dueAmount;
        } else {
          status = "OVERDUE";
        }
      }

      await prisma.feePayment.create({
        data: { amount, dueAmount, status, paidAt, feeId: fee.id, unitId: unit.id },
      });
    }
  }
  console.log("✅ 3 meses de cotas ordinárias criadas");

  // Despesas FREE (max 5/mês, sem recorrentes — distribuídas por meses)
  const expenseData = [
    { description: "Limpeza áreas comuns", amount: 120, category: "CLEANING" as const, date: new Date(now.getFullYear(), now.getMonth() - 2, 5), isRecurring: false, recurrenceInterval: null, supplierId: suppliers[0].id },
    { description: "Eletricidade áreas comuns", amount: 85.5, category: "ELECTRICITY" as const, date: new Date(now.getFullYear(), now.getMonth() - 2, 20), isRecurring: false, recurrenceInterval: null, supplierId: null },
    { description: "Manutenção elevador", amount: 250, category: "ELEVATOR" as const, date: new Date(now.getFullYear(), now.getMonth() - 1, 15), isRecurring: false, recurrenceInterval: null, supplierId: suppliers[1].id },
    { description: "Reparação fechadura porta", amount: 75, category: "REPAIRS" as const, date: new Date(now.getFullYear(), now.getMonth() - 1, 22), isRecurring: false, recurrenceInterval: null, supplierId: null },
    { description: "Seguro anual do edifício", amount: 890, category: "INSURANCE" as const, date: new Date(now.getFullYear(), now.getMonth(), 1), isRecurring: false, recurrenceInterval: null, supplierId: suppliers[2].id },
  ];

  for (const exp of expenseData) {
    await prisma.expense.create({
      data: { ...exp, condominiumId: condominium.id },
    });
  }
  console.log(`✅ ${expenseData.length} despesas criadas`);

  // ============================================
  // DADOS PRO — Residências da Marina
  // Sem limites: 10 frações, 8 condóminos, 6 fornecedores,
  //              8 meses histórico, extraordinárias, avulsas,
  //              despesas recorrentes
  // ============================================

  const proCondo = await prisma.condominium.create({
    data: {
      name: "Residências da Marina",
      address: "Av. da Marina, 128, 8500-300 Portimão",
      fiscalNumber: "509876543",
      totalPermilage: 1000,
      userId: proUser.id,
    },
  });
  console.log("✅ [PRO] Condomínio criado:", proCondo.name);

  // Condóminos PRO (8)
  const proResidents = await Promise.all([
    prisma.resident.create({ data: { name: "Sofia Rodrigues", email: "sofia.rodrigues@email.pt", phone: "+351 911 111 111", notes: "Presidente da assembleia", condominiumId: proCondo.id } }),
    prisma.resident.create({ data: { name: "Miguel Almeida", email: "miguel.almeida@email.pt", phone: "+351 922 222 222", condominiumId: proCondo.id } }),
    prisma.resident.create({ data: { name: "Teresa Lopes", email: "teresa.lopes@email.pt", phone: "+351 933 333 333", condominiumId: proCondo.id } }),
    prisma.resident.create({ data: { name: "Pedro Nunes", phone: "+351 944 444 444", notes: "Arrendatário desde 2022", condominiumId: proCondo.id } }),
    prisma.resident.create({ data: { name: "Inês Martins", email: "ines.martins@email.pt", phone: "+351 955 555 555", condominiumId: proCondo.id } }),
    prisma.resident.create({ data: { name: "André Pereira", email: "andre.pereira@email.pt", phone: "+351 966 666 666", condominiumId: proCondo.id } }),
    prisma.resident.create({ data: { name: "Catarina Vieira", phone: "+351 977 777 777", notes: "Proprietária não residente — aluga no Airbnb", condominiumId: proCondo.id } }),
    prisma.resident.create({ data: { name: "Ricardo Sousa", email: "ricardo.sousa@email.pt", phone: "+351 988 888 888", condominiumId: proCondo.id } }),
  ]);
  console.log(`✅ [PRO] ${proResidents.length} condóminos criados`);

  // Frações PRO (10)
  const proUnits = await Promise.all([
    prisma.unit.create({ data: { designation: "R/C A", floor: "R/C", permilage: 80, condominiumId: proCondo.id, residentId: proResidents[0].id } }),
    prisma.unit.create({ data: { designation: "R/C B", floor: "R/C", permilage: 80, condominiumId: proCondo.id, residentId: proResidents[1].id } }),
    prisma.unit.create({ data: { designation: "1º A", floor: "1", permilage: 110, condominiumId: proCondo.id, residentId: proResidents[2].id } }),
    prisma.unit.create({ data: { designation: "1º B", floor: "1", permilage: 110, condominiumId: proCondo.id, residentId: proResidents[3].id } }),
    prisma.unit.create({ data: { designation: "2º A", floor: "2", permilage: 120, condominiumId: proCondo.id, residentId: proResidents[4].id } }),
    prisma.unit.create({ data: { designation: "2º B", floor: "2", permilage: 120, condominiumId: proCondo.id, residentId: proResidents[5].id } }),
    prisma.unit.create({ data: { designation: "3º A", floor: "3", permilage: 130, condominiumId: proCondo.id, residentId: proResidents[6].id } }),
    prisma.unit.create({ data: { designation: "3º B", floor: "3", permilage: 130, condominiumId: proCondo.id, residentId: proResidents[7].id } }),
    prisma.unit.create({ data: { designation: "Loja 1", floor: "R/C", permilage: 60, condominiumId: proCondo.id } }),
    prisma.unit.create({ data: { designation: "Loja 2", floor: "R/C", permilage: 60, condominiumId: proCondo.id } }),
  ]);
  console.log(`✅ [PRO] ${proUnits.length} frações criadas`);

  // Valores de cota mensal PRO
  const proFeeValues = [
    { unitId: proUnits[0].id, year: currentYear, amount: 28.0 },
    { unitId: proUnits[1].id, year: currentYear, amount: 28.0 },
    { unitId: proUnits[2].id, year: currentYear, amount: 45.0 },
    { unitId: proUnits[3].id, year: currentYear, amount: 45.0 },
    { unitId: proUnits[4].id, year: currentYear, amount: 50.0 },
    { unitId: proUnits[5].id, year: currentYear, amount: 50.0 },
    { unitId: proUnits[6].id, year: currentYear, amount: 55.0 },
    { unitId: proUnits[7].id, year: currentYear, amount: 55.0 },
    { unitId: proUnits[8].id, year: currentYear, amount: 20.0 },
    { unitId: proUnits[9].id, year: currentYear, amount: 20.0 },
  ];
  const proFeeValuesPrev = proFeeValues.map((fv) => ({
    ...fv,
    year: prevYear,
    amount: Math.round(fv.amount * 0.93 * 100) / 100,
  }));

  for (const fv of [...proFeeValues, ...proFeeValuesPrev]) {
    await prisma.unitFeeValue.create({ data: fv });
  }
  console.log("✅ [PRO] Valores de cota mensal definidos para", prevYear, "e", currentYear);

  // Fornecedores PRO (6)
  const proSuppliers = await Promise.all([
    prisma.supplier.create({ data: { name: "AlgarLimpa", service: "Limpeza de áreas comuns", phone: "+351 282 111 222", email: "geral@algarlimpa.pt", fiscalNumber: "510111222", notes: "Contrato mensal — inclui limpeza da piscina", condominiumId: proCondo.id } }),
    prisma.supplier.create({ data: { name: "Schindler Portugal", service: "Manutenção de elevadores", phone: "+351 282 333 444", email: "assistencia@schindler.pt", fiscalNumber: "510333444", condominiumId: proCondo.id } }),
    prisma.supplier.create({ data: { name: "Jardinarte", service: "Jardinagem e espaços verdes", phone: "+351 282 555 666", email: "info@jardinarte.pt", condominiumId: proCondo.id } }),
    prisma.supplier.create({ data: { name: "Seguros Tranquilidade", service: "Seguro multirriscos", phone: "+351 808 290 290", email: "condominios@tranquilidade.pt", fiscalNumber: "510777888", condominiumId: proCondo.id } }),
    prisma.supplier.create({ data: { name: "AquaPool Algarve", service: "Manutenção da piscina", phone: "+351 282 999 000", email: "geral@aquapool.pt", condominiumId: proCondo.id } }),
    prisma.supplier.create({ data: { name: "ElectroSul", service: "Eletricidade e AVAC", phone: "+351 282 121 212", email: "assistencia@electrosul.pt", fiscalNumber: "510121212", condominiumId: proCondo.id } }),
  ]);
  console.log(`✅ [PRO] ${proSuppliers.length} fornecedores criados`);

  // Cotas ordinárias PRO (últimos 8 meses)
  for (let i = 7; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const feeYear = month.getFullYear();
    const valuesForYear = feeYear === currentYear ? proFeeValues : proFeeValuesPrev;
    const totalAmount = valuesForYear.reduce((sum, fv) => sum + fv.amount, 0);

    const proFee = await prisma.fee.create({
      data: {
        type: "ORDINARY",
        description: `Cota de ${monthNames[month.getMonth()]} ${month.getFullYear()}`,
        totalAmount,
        dueDate: new Date(month.getFullYear(), month.getMonth(), 8),
        condominiumId: proCondo.id,
      },
    });

    for (const unit of proUnits) {
      const feeValue = valuesForYear.find((fv) => fv.unitId === unit.id);
      const dueAmount = feeValue ? feeValue.amount : 0;
      let status: "PAID" | "PENDING" | "OVERDUE" = "PENDING";
      let paidAt: Date | null = null;
      let amount = 0;

      if (i > 0) {
        const random = Math.random();
        if (random > 0.1) {
          status = "PAID";
          paidAt = new Date(month.getFullYear(), month.getMonth(), Math.floor(Math.random() * 15) + 1);
          amount = dueAmount;
        } else {
          status = "OVERDUE";
        }
      }

      await prisma.feePayment.create({
        data: { amount, dueAmount, status, paidAt, feeId: proFee.id, unitId: unit.id },
      });
    }
  }
  console.log("✅ [PRO] 8 meses de cotas ordinárias criadas");

  // Cota extraordinária PRO 1 — impermeabilização do terraço
  const proExtraFee = await prisma.fee.create({
    data: {
      type: "EXTRAORDINARY",
      description: "Impermeabilização do terraço",
      totalAmount: 8500,
      dueDate: new Date(now.getFullYear(), now.getMonth() + 1, 15),
      condominiumId: proCondo.id,
    },
  });
  for (const unit of proUnits) {
    const dueAmount = Math.round((unit.permilage / proCondo.totalPermilage) * 8500 * 100) / 100;
    const isPaid = Math.random() > 0.4;
    await prisma.feePayment.create({
      data: {
        amount: isPaid ? dueAmount : 0, dueAmount,
        status: isPaid ? "PAID" : "PENDING",
        paidAt: isPaid ? new Date() : null,
        feeId: proExtraFee.id, unitId: unit.id,
      },
    });
  }
  console.log("✅ [PRO] Cota extraordinária criada (Impermeabilização do terraço)");

  // Cota extraordinária PRO 2 — portão da garagem
  const proExtraFee2 = await prisma.fee.create({
    data: {
      type: "EXTRAORDINARY",
      description: "Substituição do portão da garagem",
      totalAmount: 3200,
      dueDate: new Date(now.getFullYear(), now.getMonth() - 1, 20),
      condominiumId: proCondo.id,
    },
  });
  for (const unit of proUnits) {
    const dueAmount = Math.round((unit.permilage / proCondo.totalPermilage) * 3200 * 100) / 100;
    const isPaid = Math.random() > 0.25;
    await prisma.feePayment.create({
      data: {
        amount: isPaid ? dueAmount : 0, dueAmount,
        status: isPaid ? "PAID" : "OVERDUE",
        paidAt: isPaid ? new Date(now.getFullYear(), now.getMonth() - 1, Math.floor(Math.random() * 10) + 20) : null,
        feeId: proExtraFee2.id, unitId: unit.id,
      },
    });
  }
  console.log("✅ [PRO] Cota extraordinária criada (Portão da garagem)");

  // Cota avulsa PRO — reparação canalização 3º andar (só 3ºA e 3ºB pagam)
  const proCustomFee = await prisma.fee.create({
    data: {
      type: "CUSTOM",
      description: "Reparação canalização — 3º andar",
      totalAmount: 380,
      dueDate: new Date(now.getFullYear(), now.getMonth(), 25),
      condominiumId: proCondo.id,
    },
  });
  for (const unit of proUnits) {
    const is3rdFloor = unit.designation.startsWith("3º");
    const dueAmount = is3rdFloor ? 190 : 0;
    await prisma.feePayment.create({
      data: {
        amount: 0, dueAmount,
        status: dueAmount > 0 ? "PENDING" : "PAID",
        paidAt: dueAmount === 0 ? new Date() : null,
        feeId: proCustomFee.id, unitId: unit.id,
      },
    });
  }
  console.log("✅ [PRO] Cota avulsa criada (Canalização 3º andar)");

  // Despesas PRO (18 — variadas, com recorrentes)
  const proExpenses = [
    { description: "Limpeza áreas comuns - Jan", amount: 180, category: "CLEANING" as const, date: new Date(now.getFullYear(), now.getMonth() - 7, 5), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[0].id, isPaid: true },
    { description: "Limpeza áreas comuns - Fev", amount: 180, category: "CLEANING" as const, date: new Date(now.getFullYear(), now.getMonth() - 6, 5), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[0].id, isPaid: true },
    { description: "Limpeza áreas comuns - Mar", amount: 180, category: "CLEANING" as const, date: new Date(now.getFullYear(), now.getMonth() - 5, 5), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[0].id, isPaid: true },
    { description: "Limpeza áreas comuns - Abr", amount: 180, category: "CLEANING" as const, date: new Date(now.getFullYear(), now.getMonth() - 4, 5), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[0].id, isPaid: true },
    { description: "Manutenção elevador - T1", amount: 320, category: "ELEVATOR" as const, date: new Date(now.getFullYear(), now.getMonth() - 6, 15), isRecurring: true, recurrenceInterval: "QUARTERLY" as const, supplierId: proSuppliers[1].id, isPaid: true },
    { description: "Manutenção elevador - T2", amount: 320, category: "ELEVATOR" as const, date: new Date(now.getFullYear(), now.getMonth() - 3, 15), isRecurring: true, recurrenceInterval: "QUARTERLY" as const, supplierId: proSuppliers[1].id, isPaid: true },
    { description: "Jardinagem - Jan", amount: 95, category: "MAINTENANCE" as const, date: new Date(now.getFullYear(), now.getMonth() - 7, 20), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[2].id, isPaid: true },
    { description: "Jardinagem - Fev", amount: 95, category: "MAINTENANCE" as const, date: new Date(now.getFullYear(), now.getMonth() - 6, 20), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[2].id, isPaid: true },
    { description: "Jardinagem - Mar", amount: 95, category: "MAINTENANCE" as const, date: new Date(now.getFullYear(), now.getMonth() - 5, 20), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[2].id, isPaid: true },
    { description: "Seguro anual multirriscos", amount: 1250, category: "INSURANCE" as const, date: new Date(now.getFullYear(), now.getMonth() - 4, 1), isRecurring: true, recurrenceInterval: "ANNUAL" as const, supplierId: proSuppliers[3].id, isPaid: true },
    { description: "Manutenção piscina - abertura", amount: 450, category: "MAINTENANCE" as const, date: new Date(now.getFullYear(), now.getMonth() - 3, 1), isRecurring: false, recurrenceInterval: null, supplierId: proSuppliers[4].id, isPaid: true },
    { description: "Eletricidade áreas comuns - Mar", amount: 142.3, category: "ELECTRICITY" as const, date: new Date(now.getFullYear(), now.getMonth() - 5, 25), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[5].id, isPaid: true },
    { description: "Eletricidade áreas comuns - Abr", amount: 138.7, category: "ELECTRICITY" as const, date: new Date(now.getFullYear(), now.getMonth() - 4, 25), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[5].id, isPaid: true },
    { description: "Água - áreas comuns / piscina", amount: 68.5, category: "WATER" as const, date: new Date(now.getFullYear(), now.getMonth() - 3, 18), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: null, isPaid: true },
    { description: "Reparação intercomunicador", amount: 120, category: "REPAIRS" as const, date: new Date(now.getFullYear(), now.getMonth() - 2, 10), isRecurring: false, recurrenceInterval: null, supplierId: null, isPaid: true },
    { description: "Pintura paredes garagem", amount: 680, category: "MAINTENANCE" as const, date: new Date(now.getFullYear(), now.getMonth() - 1, 5), isRecurring: false, recurrenceInterval: null, supplierId: null, isPaid: true },
    { description: "Desentupimento canalização geral", amount: 210, category: "REPAIRS" as const, date: new Date(now.getFullYear(), now.getMonth() - 1, 22), isRecurring: false, recurrenceInterval: null, supplierId: null, isPaid: false },
    { description: "Eletricidade áreas comuns - corrente", amount: 155.0, category: "ELECTRICITY" as const, date: new Date(now.getFullYear(), now.getMonth(), 3), isRecurring: true, recurrenceInterval: "MONTHLY" as const, supplierId: proSuppliers[5].id, isPaid: false },
  ];

  for (const exp of proExpenses) {
    const { isPaid, ...data } = exp;
    await prisma.expense.create({
      data: { ...data, isPaid, condominiumId: proCondo.id },
    });
  }
  console.log(`✅ [PRO] ${proExpenses.length} despesas criadas`);

  // ============================================
  // RESUMO
  // ============================================
  console.log("\n🎉 Seed concluída com sucesso!");
  console.log("\n📋 Conta FREE (funcionalidades limitadas):");
  console.log("   📧 admin@condomanager.pt / 123456");
  console.log("   🏢 Edifício Solar do Tejo — 2 frações, 2 condóminos, 3 fornecedores");
  console.log("   💰 3 meses de cotas ordinárias (sem extraordinárias/avulsas)");
  console.log("   📊 5 despesas (sem recorrentes)");
  console.log("\n📋 Conta PRO (todas as funcionalidades):");
  console.log("   📧 pro@condomanager.pt / 123456");
  console.log("   🏢 Residências da Marina — 10 frações, 8 condóminos, 6 fornecedores");
  console.log("   💰 8 meses de cotas ordinárias + 2 extraordinárias + 1 avulsa");
  console.log("   📊 18 despesas (recorrentes + pontuais)");
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
