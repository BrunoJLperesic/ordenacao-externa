/* ============================================================================
 * SIMULADOR INTERATIVO DE ORDENAÇÃO EXTERNA EM C (QUICKSORT & HEAPSORT)
 * Buffer RAM (M) e Total de Elementos (N) configuráveis, passo a passo e código C
 * ============================================================================ */

const MIN_RAM_SIZE = 2;
const MAX_RAM_SIZE = 16;
const MIN_TOTAL_ELEMENTS = 2;
const MAX_TOTAL_ELEMENTS = 60;

let ramSize = 4;
let currentMethod = 'quicksort'; // 'quicksort' | 'heapsort'
let inputArray = [45, 12, 78, 23, 89, 34, 15, 67, 51, 8, 92, 29];
let steps = [];
let currentStepIndex = 0;

/* ============================================================================
 * CÓDIGOS EM C COMPLETOS E COMPILÁVEIS (EXIBIÇÃO SINCRONIZADA + EXPORTAÇÃO)
 * Compatíveis com C89/C99/C11 (gcc) e C++ (g++ / Dev-C++)
 * ============================================================================ */
function getExportFilename(method = currentMethod) {
    return method === 'heapsort'
        ? 'ordenacao_externa_heapsort.c'
        : 'ordenacao_externa_quicksort.c';
}

function getCodeLinesForMethod(method = currentMethod, data = inputArray, mSize = ramSize) {
    const isHeap = (method === 'heapsort');
    const safeData = (Array.isArray(data) && data.length >= MIN_TOTAL_ELEMENTS)
        ? data
        : [45, 12, 78, 23, 89, 34, 15, 67, 51, 8, 92, 29];
    const nTotal = safeData.length;
    const dadosInit = safeData.join(', ');

    const header = [
        isHeap
            ? "/* ORDENACAO EXTERNA EM C - METODO 2: HEAPSORT NA RAM + K-WAY MERGE */"
            : "/* ORDENACAO EXTERNA EM C - METODO 1: QUICKSORT NA RAM + K-WAY MERGE */",
        "#include <stdio.h>",
        "#include <stdlib.h>",
        "",
        `#define TAM_RAM ${mSize}       /* Capacidade maxima da Memoria RAM (M = ${mSize}) */`,
        `#define TOTAL_REG ${nTotal}    /* Total de registros no disco (N = ${nTotal})     */`,
        "",
        "void trocar(int *a, int *b) {",
        "    int temp = *a;",
        "    *a = *b;",
        "    *b = temp;",
        "}",
        ""
    ];

    const sortMethodLines = isHeap
        ? [
            "void heapify(int *buffer, int n, int i) {",
            "    int maior = i;       /* Raiz da subarvore */",
            "    int esq = 2 * i + 1; /* Filho esquerdo    */",
            "    int dir = 2 * i + 2; /* Filho direito     */",
            "    if (esq < n && buffer[esq] > buffer[maior]) maior = esq;",
            "    if (dir < n && buffer[dir] > buffer[maior]) maior = dir;",
            "    if (maior != i) {",
            "        trocar(&buffer[i], &buffer[maior]);",
            "        heapify(buffer, n, maior);",
            "    }",
            "}",
            "",
            "void heapsort(int *buffer, int n) {",
            "    int i, fim;",
            "    /* 1. Constroi o Max-Heap (reorganiza vetor em arvore) */",
            "    for (i = n / 2 - 1; i >= 0; i--) {",
            "        heapify(buffer, n, i);",
            "    }",
            "    /* 2. Extrai a raiz (maior) e restaura o Max-Heap */",
            "    for (fim = n - 1; fim > 0; fim--) {",
            "        trocar(&buffer[0], &buffer[fim]);",
            "        heapify(buffer, fim, 0);",
            "    }",
            "}",
            ""
        ]
        : [
            "int particionar(int *buffer, int esq, int dir) {",
            "    int pivo = buffer[dir]; /* Pivo = ultimo elemento da particao */",
            "    int i = esq - 1;",
            "    int j;",
            "    for (j = esq; j < dir; j++) {",
            "        if (buffer[j] <= pivo) {" ,
            "            i++;",
            "            trocar(&buffer[i], &buffer[j]);",
            "        }",
            "    }",
            "    trocar(&buffer[i + 1], &buffer[dir]); /* Posiciona o pivo */",
            "    return i + 1;",
            "}",
            "",
            "void quicksort(int *buffer, int esq, int dir) {",
            "    if (esq < dir) {",
            "        int pos_pivo = particionar(buffer, esq, dir);",
            "        quicksort(buffer, esq, pos_pivo - 1);",
            "        quicksort(buffer, pos_pivo + 1, dir);",
            "    }",
            "}",
            ""
        ];

    const externalSortAndMain = [
        "/* FASE 1: Le blocos de tamanho TAM_RAM do Disco, ordena na RAM e grava Runs */",
        "int gerarRuns(const char *arq_in) {",
        "    FILE *entrada = fopen(arq_in, \"rb\");",
        "    int *buffer;",
        "    int num_runs = 0, lidos;",
        "    if (!entrada) { perror(\"Erro ao abrir entrada\"); return 0; }",
        "    buffer = (int *)malloc(TAM_RAM * sizeof(int));",
        "    if (!buffer) { fclose(entrada); return 0; }",
        "    while ((lidos = (int)fread(buffer, sizeof(int), TAM_RAM, entrada)) > 0) {",
        "        char nome_run[32];",
        "        FILE *f_run;",
        "        int m;",
        isHeap ? "        heapsort(buffer, lidos);" : "        quicksort(buffer, 0, lidos - 1);",
        "        sprintf(nome_run, \"run_%d.bin\", num_runs);",
        "        f_run = fopen(nome_run, \"wb\");",
        "        if (!f_run) { free(buffer); fclose(entrada); return num_runs; }",
        "        fwrite(buffer, sizeof(int), lidos, f_run);",
        "        fclose(f_run);",
        "        printf(\"Run %d gravada (%s): \", num_runs, nome_run);",
        "        for (m = 0; m < lidos; m++) printf(\"%d \", buffer[m]);",
        "        printf(\"\\n\");",
        "        num_runs++;",
        "    }",
        "    free(buffer);",
        "    fclose(entrada);",
        "    return num_runs;",
        "}",
        "",
        "/* FASE 2: Intercalacao Balanceada de K-Caminhos (K-Way Merge) */",
        "void intercalarRuns(const char *arq_out, int num_runs) {",
        "    FILE **runs;",
        "    int *cabeca, *ativa;",
        "    FILE *saida;",
        "    int k;",
        "    if (num_runs <= 0) return;",
        "    runs   = (FILE **)malloc(num_runs * sizeof(FILE *));",
        "    cabeca = (int *)malloc(num_runs * sizeof(int));",
        "    ativa  = (int *)malloc(num_runs * sizeof(int));",
        "    if (!runs || !cabeca || !ativa) {",
        "        free(runs); free(cabeca); free(ativa);",
        "        return;",
        "    }",
        "    for (k = 0; k < num_runs; k++) {",
        "        char nome[32];",
        "        sprintf(nome, \"run_%d.bin\", k);",
        "        runs[k] = fopen(nome, \"rb\");",
        "        ativa[k] = (runs[k] && fread(&cabeca[k], sizeof(int), 1, runs[k]) == 1);",
        "    }",
        "    saida = fopen(arq_out, \"wb\");",
        "    if (!saida) {",
        "        for (k = 0; k < num_runs; k++) if (runs[k]) fclose(runs[k]);",
        "        free(runs); free(cabeca); free(ativa);",
        "        return;",
        "    }",
        "    while (1) {",
        "        int menor_val = 0, run_vencedora = -1;",
        "        for (k = 0; k < num_runs; k++) {",
        "            if (ativa[k] && (run_vencedora == -1 || cabeca[k] < menor_val)) {",
        "                menor_val = cabeca[k];",
        "                run_vencedora = k;",
        "            }",
        "        }",
        "        if (run_vencedora == -1) break; /* Fim da intercalacao */",
        "        fwrite(&menor_val, sizeof(int), 1, saida);",
        "        if (fread(&cabeca[run_vencedora], sizeof(int), 1, runs[run_vencedora]) != 1)",
        "            ativa[run_vencedora] = 0; /* Run esgotada (EOF) */",
        "    }",
        "    fclose(saida);",
        "    for (k = 0; k < num_runs; k++) {",
        "        char nome[32];",
        "        if (runs[k]) fclose(runs[k]);",
        "        sprintf(nome, \"run_%d.bin\", k);",
        "        remove(nome);",
        "    }",
        "    free(runs);",
        "    free(cabeca);",
        "    free(ativa);",
        "}",
        "",
        "int main(void) {",
        `    int dados[TOTAL_REG] = {${dadosInit}};`,
        "    FILE *f_in, *f_out;",
        "    int num_runs, val, i;",
        "",
        "    f_in = fopen(\"entrada.bin\", \"wb\");",
        "    if (!f_in) { perror(\"Erro ao criar entrada.bin\"); return 1; }",
        "    fwrite(dados, sizeof(int), TOTAL_REG, f_in);",
        "    fclose(f_in);",
        "",
        isHeap
            ? "    printf(\"=== ORDENACAO EXTERNA EM C (HEAPSORT + K-WAY MERGE) ===\\n\");"
            : "    printf(\"=== ORDENACAO EXTERNA EM C (QUICKSORT + K-WAY MERGE) ===\\n\");",
        "    printf(\"Entrada no disco (entrada.bin): \");",
        "    for (i = 0; i < TOTAL_REG; i++) printf(\"%d \", dados[i]);",
        "    printf(\"\\n\\n--- FASE 1: Geracao das Runs (M = %d na RAM) ---\\n\", TAM_RAM);",
        "",
        "    num_runs = gerarRuns(\"entrada.bin\");",
        "    intercalarRuns(\"saida.bin\", num_runs);",
        "",
        "    printf(\"\\n--- FASE 2: Arquivo Final Ordenado (saida.bin) ---\\n\");",
        "    f_out = fopen(\"saida.bin\", \"rb\");",
        "    if (!f_out) { perror(\"Erro ao ler saida.bin\"); return 1; }",
        "    while (fread(&val, sizeof(int), 1, f_out) == 1) printf(\"%d \", val);",
        "    printf(\"\\n\");",
        "    fclose(f_out);",
        "    return 0;",
        "}"
    ];

    return [...header, ...sortMethodLines, ...externalSortAndMain];
}

/* ============================================================================
 * GERADOR DE PASSOS DA SIMULAÇÃO (QUICKSORT E HEAPSORT + K-WAY MERGE)
 * Suporta qualquer capacidade de buffer M (ramSize) e total de elementos N
 * ============================================================================ */
function cloneRuns(runs) {
    return runs.map(r => ({
        values: [...r.values],
        headIdx: r.headIdx
    }));
}

function generateSimulationSteps(data, method, mSize = ramSize) {
    const totalElements = data.length;
    const numRuns = Math.ceil(totalElements / mSize);
    const allSteps = [];
    let reads = 0;
    let writes = 0;
    let comps = 0;
    let swaps = 0;

    const runsDisk = Array.from({ length: numRuns }, () => ({
        values: [],
        headIdx: -1
    }));
    const outputDisk = [];

    function padBuffer(arr) {
        const res = Array(mSize).fill(null);
        for (let idx = 0; idx < arr.length && idx < mSize; idx++) {
            res[idx] = arr[idx];
        }
        return res;
    }

    function emptyPtrs() {
        return Array.from({ length: mSize }, () => []);
    }

    function pushStep(cfg) {
        allSteps.push({
            phaseId: cfg.phaseId || 'init',
            phaseLabel: cfg.phaseLabel || 'FASE 0: Inicialização',
            title: cfg.title || '',
            description: cfg.description || '',
            cCall: cfg.cCall || '',
            note: cfg.note || `Memória RAM: M = ${mSize} registros | Disco: N = ${totalElements} registros`,
            activeFunc: cfg.activeFunc || 'main()',
            codeLines: cfg.codeLines || [1],
            macroNode: cfg.macroNode || 'input',
            macroArrow: cfg.macroArrow || null,
            transferTop: cfg.transferTop || { active: false, text: `Leitura em Bloco: fread(buffer, sizeof(int), ${mSize}, entrada)` },
            transferBottom: cfg.transferBottom || { active: false, direction: 'down', text: 'Gravação no Disco: fwrite(...)' },
            inputDisk: {
                readingChunk: cfg.readingChunk !== undefined ? cfg.readingChunk : -1,
                processedCount: cfg.processedCount !== undefined ? cfg.processedCount : 0
            },
            ramMode: cfg.ramMode || 'sort',
            ramBuffer: cfg.ramBuffer ? padBuffer(cfg.ramBuffer) : Array(mSize).fill(null),
            ramStates: cfg.ramStates ? [...cfg.ramStates] : Array(mSize).fill(''),
            ramPointers: cfg.ramPointers ? cfg.ramPointers.map(p => [...p]) : emptyPtrs(),
            ramArrow: cfg.ramArrow ? { ...cfg.ramArrow } : null,
            qsDetails: cfg.qsDetails ? { ...cfg.qsDetails } : null,
            heapDetails: cfg.heapDetails ? { ...cfg.heapDetails } : null,
            runsDisk: cloneRuns(runsDisk),
            activeRunIndex: cfg.activeRunIndex !== undefined ? cfg.activeRunIndex : -1,
            mergeState: cfg.mergeState ? JSON.parse(JSON.stringify(cfg.mergeState)) : null,
            outputDisk: [...outputDisk],
            justWrittenIdx: cfg.justWrittenIdx !== undefined ? cfg.justWrittenIdx : -1,
            metrics: { reads, writes, comps, swaps },
            vars: cfg.vars ? { ...cfg.vars } : {}
        });
    }

    const isHeap = (method === 'heapsort');
    const lineOffset = isHeap ? 3 : 0;

    // PASSO 1: Visão geral do problema da Ordenação Externa
    pushStep({
        phaseId: 'init',
        phaseLabel: 'FASE 0: Problema & Inicialização',
        title: `Por que usar Ordenação Externa? (${isHeap ? 'Método HeapSort' : 'Método QuickSort'})`,
        description: `Temos o arquivo "entrada.bin" no Disco Secundário com N = ${totalElements} registros desordenados e nossa Memória Principal (RAM) comporta M = ${mSize} registros no buffer. A Ordenação Externa atua em 2 fases: (1) Geração de ${numRuns} ${numRuns === 1 ? 'partição ordenada (Run)' : 'partições ordenadas (Runs)'} usando ${isHeap ? 'HeapSort' : 'QuickSort'} na RAM e (2) Intercalação K-Way Merge.`,
        cCall: `FILE *entrada = fopen("entrada.bin", "rb"); buffer = (int *)malloc(${mSize} * sizeof(int));`,
        note: `Configuração: N = ${totalElements} no disco | Buffer M = ${mSize} na RAM ➔ K = ⌈${totalElements}/${mSize}⌉ = ${numRuns} ${numRuns === 1 ? 'Run' : 'Runs'}.`,
        activeFunc: 'gerarRuns()',
        codeLines: [38 + lineOffset, 40 + lineOffset, 42 + lineOffset],
        macroNode: 'input',
        vars: { N_disco: totalElements, M_ram: mSize, K_runs: numRuns, metodo_RAM: isHeap ? '"HeapSort"' : '"QuickSort"' }
    });

    // FASE 1: GERAÇÃO DAS K RUNS
    for (let runIdx = 0; runIdx < numRuns; runIdx++) {
        const phaseId = `run${runIdx}`;
        const phaseLabel = `FASE 1: Run #${runIdx} (${isHeap ? 'HeapSort' : 'QuickSort'} na RAM)`;
        const startIdx = runIdx * mSize;
        const buf = data.slice(startIdx, startIdx + mSize);
        const lidos = buf.length;

        // 1. Leitura em Bloco do Disco para a RAM (fread)
        reads += lidos;
        pushStep({
            phaseId,
            phaseLabel,
            title: `Run #${runIdx}: Leitura do Bloco ${runIdx} do Disco para a RAM (fread)`,
            description: `Lemos ${lidos} ${lidos === 1 ? 'registro' : 'registros'} [${buf.join(', ')}] do arquivo "entrada.bin" no disco para o vetor "buffer[0..${mSize - 1}]" na Memória RAM${lidos < mSize ? ` (último bloco parcial: lidos = ${lidos} < M = ${mSize})` : ''}.`,
            cCall: `lidos = (int)fread(buffer, sizeof(int), ${mSize}, entrada); // lidos = ${lidos}`,
            note: `Acesso sequencial em bloco minimiza o tempo de busca (seek) do disco rígido/SSD.`,
            activeFunc: 'gerarRuns()',
            codeLines: [44 + lineOffset],
            macroNode: 'ram-sort',
            macroArrow: 'read',
            transferTop: { active: true, text: `fread(buffer, sizeof(int), ${mSize}, entrada) ➔ [${buf.join(', ')}]` },
            readingChunk: runIdx,
            processedCount: startIdx,
            ramBuffer: buf,
            qsDetails: !isHeap ? {
                esq: 0, dir: lidos - 1, pivo: null, i: null, j: null,
                lessVals: [], greaterVals: [],
                ruleText: `Bloco recém-carregado (${lidos} ${lidos === 1 ? 'elemento' : 'elementos'}). Prestes a iniciar quicksort(buffer, 0, ${lidos - 1}).`
            } : null,
            heapDetails: isHeap ? {
                validLen: lidos, heapSize: lidos, activeParent: -1, leftChild: -1, rightChild: -1, largest: -1,
                treeArrow: null,
                subphaseText: `Bloco recém-carregado na RAM (${lidos} ${lidos === 1 ? 'nó' : 'nós'}). Representado como árvore binária completa para o HeapSort.`
            } : null,
            vars: { num_runs: runIdx, lidos, 'buffer[]': `[${buf.join(', ')}]` }
        });

        // 2. Ordenação Interna na RAM: QUICKSORT vs HEAPSORT
        if (!isHeap) {
            // ================= SIMULAÇÃO DETALHADA DO QUICKSORT NA RAM =================
            const sortedFlags = Array(mSize).fill(false);

            function makeStates(override = {}) {
                return Array.from({ length: mSize }, (_, idx) => {
                    if (override[idx]) return override[idx];
                    return (idx < lidos && sortedFlags[idx]) ? 'sorted' : '';
                });
            }

            function simQuickSort(esq, dir) {
                if (esq >= dir) {
                    if (esq >= 0 && esq < lidos) {
                        sortedFlags[esq] = true;
                        pushStep({
                            phaseId,
                            phaseLabel,
                            title: `Run #${runIdx} (QuickSort): Sub-vetor unitário [${esq}..${dir}] já ordenado`,
                            description: `A partição possui apenas 1 elemento (buffer[${esq}] = ${buf[esq]}), portanto já está em sua posição definitiva na RAM.`,
                            cCall: `quicksort(buffer, ${esq}, ${dir}); // Caso base: esq >= dir`,
                            activeFunc: 'quicksort()',
                            codeLines: [28, 29],
                            macroNode: 'ram-sort',
                            readingChunk: runIdx,
                            processedCount: startIdx + lidos,
                            ramBuffer: buf,
                            ramStates: makeStates(),
                            qsDetails: {
                                esq, dir, pivo: buf[esq], i: esq, j: esq,
                                lessVals: [], greaterVals: [],
                                ruleText: `Caso base da recursão atingido no índice ${esq} (valor ${buf[esq]}).`
                            },
                            vars: { num_runs: runIdx, esq, dir, 'buffer[esq]': buf[esq] }
                        });
                    }
                    return;
                }

                const pivo = buf[dir];
                let i = esq - 1;

                const ptrInit = emptyPtrs();
                ptrInit[esq].push('esq');
                ptrInit[dir].push('dir', `pivô=${pivo}`);

                pushStep({
                    phaseId,
                    phaseLabel,
                    title: `Run #${runIdx} (QuickSort): Escolhendo Pivô na partição [${esq}..${dir}]`,
                    description: `Iniciamos particionar(buffer, ${esq}, ${dir}). O último elemento da partição (buffer[${dir}] = ${pivo}) é escolhido como Pivô. O índice "i" começa em ${i} (antes de "esq").`,
                    cCall: `int pivo = buffer[${dir}]; /* ${pivo} */ int i = ${esq} - 1;`,
                    activeFunc: 'particionar()',
                    codeLines: [14, 15, 16],
                    macroNode: 'ram-sort',
                    readingChunk: runIdx,
                    processedCount: startIdx + lidos,
                    ramBuffer: buf,
                    ramStates: makeStates({ [dir]: 'pivot' }),
                    ramPointers: ptrInit,
                    qsDetails: {
                        esq, dir, pivo, i, j: esq,
                        lessVals: [], greaterVals: [],
                        ruleText: `Objetivo: colocar todos os elementos ≤ ${pivo} à esquerda de 'i' e os > ${pivo} à direita.`
                    },
                    vars: { esq, dir, pivo, i, j: esq }
                });

                for (let j = esq; j < dir; j++) {
                    comps++;
                    const isLessOrEqual = buf[j] <= pivo;
                    const ptrComp = emptyPtrs();
                    if (i >= 0 && i < lidos) ptrComp[i].push(`i=${i}`);
                    ptrComp[j].push(`j=${j}`);
                    ptrComp[dir].push(`pivô=${pivo}`);

                    const lessNow = buf.slice(esq, Math.max(esq, i + 1));
                    const greaterNow = buf.slice(Math.max(esq, i + 1), j);

                    pushStep({
                        phaseId,
                        phaseLabel,
                        title: `Run #${runIdx} (QuickSort): Comparando buffer[${j}] (${buf[j]}) com o Pivô (${pivo})`,
                        description: `Verificamos se buffer[${j}] (${buf[j]}) <= pivô (${pivo}). Resultado: ${isLessOrEqual ? 'VERDADEIRO (é menor/igual ao pivô, deve ir para a partição esquerda!)' : 'FALSO (é maior que o pivô, permanece na partição direita)'}.`,
                        cCall: `if (buffer[${j}] <= pivo) // ${buf[j]} <= ${pivo} ➔ ${isLessOrEqual ? 'Verdadeiro' : 'Falso'}`,
                        activeFunc: 'particionar()',
                        codeLines: [18, 19],
                        macroNode: 'ram-sort',
                        readingChunk: runIdx,
                        processedCount: startIdx + lidos,
                        ramBuffer: buf,
                        ramStates: makeStates({ [dir]: 'pivot', [j]: 'compare' }),
                        ramPointers: ptrComp,
                        ramArrow: { from: j, to: dir, type: 'compare', label: `${buf[j]} ≤ ${pivo}?` },
                        qsDetails: {
                            esq, dir, pivo, i, j,
                            lessVals: lessNow, greaterVals: greaterNow,
                            ruleText: isLessOrEqual
                                ? `${buf[j]} ≤ ${pivo}: incrementamos 'i' para ${i + 1} e trocamos buffer[${i + 1}] com buffer[${j}].`
                                : `${buf[j]} > ${pivo}: nenhuma troca necessária; apenas avançamos 'j'.`
                        },
                        vars: { esq, dir, pivo, i, j, 'buffer[j]': buf[j] }
                    });

                    if (isLessOrEqual) {
                        i++;
                        if (i !== j) {
                            swaps++;
                            const valI = buf[i];
                            const valJ = buf[j];
                            const temp = buf[i];
                            buf[i] = buf[j];
                            buf[j] = temp;

                            const ptrSwap = emptyPtrs();
                            ptrSwap[i].push(`i=${i}`);
                            ptrSwap[j].push(`j=${j}`);
                            ptrSwap[dir].push(`pivô=${pivo}`);

                            pushStep({
                                phaseId,
                                phaseLabel,
                                title: `Run #${runIdx} (QuickSort): Troca (Swap) entre buffer[${i}] e buffer[${j}]`,
                                description: `Como ${valJ} <= ${pivo}, incrementamos i = ${i} e trocamos buffer[${i}] (${valI}) com buffer[${j}] (${valJ}) na RAM para expandir a região dos menores que o pivô.`,
                                cCall: `i++; trocar(&buffer[${i}], &buffer[${j}]); // Trocou ${valI} ⇄ ${valJ}`,
                                activeFunc: 'particionar()',
                                codeLines: [20, 21],
                                macroNode: 'ram-sort',
                                readingChunk: runIdx,
                                processedCount: startIdx + lidos,
                                ramBuffer: buf,
                                ramStates: makeStates({ [dir]: 'pivot', [i]: 'swap', [j]: 'swap' }),
                                ramPointers: ptrSwap,
                                ramArrow: { from: i, to: j, type: 'swap', label: `Swap ${valI} ⇄ ${valJ}` },
                                qsDetails: {
                                    esq, dir, pivo, i, j,
                                    lessVals: buf.slice(esq, i + 1),
                                    greaterVals: buf.slice(i + 1, j + 1),
                                    ruleText: `Região ≤ Pivô agora contém [${buf.slice(esq, i + 1).join(', ')}].`
                                },
                                vars: { esq, dir, pivo, i, j }
                            });
                        } else {
                            const ptrSame = emptyPtrs();
                            ptrSame[i].push(`i=j=${i}`);
                            ptrSame[dir].push(`pivô=${pivo}`);

                            pushStep({
                                phaseId,
                                phaseLabel,
                                title: `Run #${runIdx} (QuickSort): Avança i = ${i} (Elemento já está na esquerda)`,
                                description: `Incrementamos i para ${i}. Como i == j (${i}), o elemento ${buf[i]} já está na posição correta da região ≤ pivô.`,
                                cCall: `i++; trocar(&buffer[${i}], &buffer[${j}]); // i == j (${i})`,
                                activeFunc: 'particionar()',
                                codeLines: [20, 21],
                                macroNode: 'ram-sort',
                                readingChunk: runIdx,
                                processedCount: startIdx + lidos,
                                ramBuffer: buf,
                                ramStates: makeStates({ [dir]: 'pivot', [i]: 'compare' }),
                                ramPointers: ptrSame,
                                qsDetails: {
                                    esq, dir, pivo, i, j,
                                    lessVals: buf.slice(esq, i + 1),
                                    greaterVals: [],
                                    ruleText: `Elemento ${buf[i]} mantido na região ≤ Pivô.`
                                },
                                vars: { esq, dir, pivo, i, j }
                            });
                        }
                    }
                }

                // Posiciona o pivô em i + 1
                const posPivo = i + 1;
                if (posPivo !== dir) {
                    swaps++;
                    const oldVal = buf[posPivo];
                    buf[posPivo] = buf[dir];
                    buf[dir] = oldVal;
                }
                sortedFlags[posPivo] = true;

                const ptrFinal = emptyPtrs();
                ptrFinal[posPivo].push(`pos_pivo=${posPivo}`);

                pushStep({
                    phaseId,
                    phaseLabel,
                    title: `Run #${runIdx} (QuickSort): Pivô ${pivo} posicionado em definitivo no índice ${posPivo}`,
                    description: `Trocamos buffer[${posPivo}] com buffer[${dir}] (Pivô = ${pivo}). Agora o Pivô ${pivo} está em sua posição final exata na Run: todos à esquerda são ≤ ${pivo} e todos à direita são > ${pivo}!`,
                    cCall: `trocar(&buffer[${posPivo}], &buffer[${dir}]); return ${posPivo};`,
                    activeFunc: 'particionar()',
                    codeLines: [24, 25],
                    macroNode: 'ram-sort',
                    readingChunk: runIdx,
                    processedCount: startIdx + lidos,
                    ramBuffer: buf,
                    ramStates: makeStates({ [posPivo]: 'sorted' }),
                    ramPointers: ptrFinal,
                    ramArrow: posPivo !== dir ? { from: posPivo, to: dir, type: 'swap', label: `Pivô ➔ [${posPivo}]` } : null,
                    qsDetails: {
                        esq, dir, pivo, i: posPivo, j: dir,
                        lessVals: buf.slice(esq, posPivo),
                        greaterVals: buf.slice(posPivo + 1, dir + 1),
                        ruleText: `Pivô ${pivo} fixado no índice ${posPivo}! Chamadas recursivas para [${esq}..${posPivo - 1}] e [${posPivo + 1}..${dir}].`
                    },
                    vars: { pos_pivo: posPivo, pivo, 'buffer[]': `[${buf.join(', ')}]` }
                });

                simQuickSort(esq, posPivo - 1);
                simQuickSort(posPivo + 1, dir);
            }

            simQuickSort(0, lidos - 1);

        } else {
            // ================= SIMULAÇÃO DETALHADA DO HEAPSORT NA RAM =================
            const lockedFlags = Array(mSize).fill(false);

            function makeHeapStates(override = {}) {
                return Array.from({ length: mSize }, (_, idx) => {
                    if (override[idx]) return override[idx];
                    return (idx < lidos && lockedFlags[idx]) ? 'sorted' : '';
                });
            }

            function simHeapify(n, i, contextLabel) {
                let maior = i;
                const esq = 2 * i + 1;
                const dir = 2 * i + 2;

                const ptrs = emptyPtrs();
                ptrs[i].push(`pai(${i})`);
                if (esq < n) ptrs[esq].push(`esq(${esq})`);
                if (dir < n) ptrs[dir].push(`dir(${dir})`);

                if (esq < n) comps++;
                if (dir < n) comps++;

                if (esq < n && buf[esq] > buf[maior]) maior = esq;
                if (dir < n && buf[dir] > buf[maior]) maior = dir;

                const statesComp = { [i]: 'pivot' };
                if (esq < n) statesComp[esq] = 'compare';
                if (dir < n) statesComp[dir] = 'compare';

                pushStep({
                    phaseId,
                    phaseLabel,
                    title: `Run #${runIdx} (HeapSort): heapify(buffer, n=${n}, pai=${i}) — ${contextLabel}`,
                    description: `Inspecionamos o nó pai no índice ${i} (valor ${buf[i]}) e seus filhos dentro do heap de tamanho ${n}: ${esq < n ? `filho esq [${esq}]=${buf[esq]}` : 'sem filho esq'}${dir < n ? `, filho dir [${dir}]=${buf[dir]}` : ''}. O maior entre eles está no índice ${maior} (valor ${buf[maior]}).`,
                    cCall: `heapify(buffer, ${n}, ${i}); // maior = ${maior} (valor ${buf[maior]})`,
                    activeFunc: 'heapify()',
                    codeLines: [14, 15, 16, 17, 18, 19],
                    macroNode: 'ram-sort',
                    readingChunk: runIdx,
                    processedCount: startIdx + lidos,
                    ramBuffer: buf,
                    ramStates: makeHeapStates(statesComp),
                    ramPointers: ptrs,
                    ramArrow: maior !== i ? { from: i, to: maior, type: 'compare', label: `${buf[maior]} > ${buf[i]}` } : null,
                    heapDetails: {
                        validLen: lidos,
                        heapSize: n,
                        activeParent: i,
                        leftChild: esq < n ? esq : -1,
                        rightChild: dir < n ? dir : -1,
                        largest: maior,
                        treeArrow: maior !== i ? { from: i, to: maior, type: 'compare', label: `Maior: ${buf[maior]}` } : null,
                        subphaseText: maior !== i
                            ? `Filho [${maior}] (${buf[maior]}) é maior que o pai [${i}] (${buf[i]}) → Viola propriedade Max-Heap, precisa trocar!`
                            : `Pai [${i}] (${buf[i]}) já é maior ou igual aos seus filhos → Subárvore obedece ao Max-Heap!`
                    },
                    vars: { n_heap: n, pai_i: i, esq: esq < n ? esq : 'N/A', dir: dir < n ? dir : 'N/A', maior }
                });

                if (maior !== i) {
                    swaps++;
                    const valPai = buf[i];
                    const valFilho = buf[maior];
                    buf[i] = valFilho;
                    buf[maior] = valPai;

                    const ptrSwap = emptyPtrs();
                    ptrSwap[i].push(`pai(${i})`);
                    ptrSwap[maior].push(`trocado(${maior})`);

                    pushStep({
                        phaseId,
                        phaseLabel,
                        title: `Run #${runIdx} (HeapSort): Troca na Árvore Heap entre [${i}] (${valPai}) e [${maior}] (${valFilho})`,
                        description: `Subimos o maior valor (${valFilho}) para o nó pai [${i}] e descemos ${valPai} para o nó filho [${maior}], restaurando a propriedade de Max-Heap (pai ≥ filhos).`,
                        cCall: `trocar(&buffer[${i}], &buffer[${maior}]); // ${valPai} ⇄ ${valFilho}`,
                        activeFunc: 'heapify()',
                        codeLines: [20, 21, 22],
                        macroNode: 'ram-sort',
                        readingChunk: runIdx,
                        processedCount: startIdx + lidos,
                        ramBuffer: buf,
                        ramStates: makeHeapStates({ [i]: 'swap', [maior]: 'swap' }),
                        ramPointers: ptrSwap,
                        ramArrow: { from: i, to: maior, type: 'swap', label: `Swap ${valPai} ⇄ ${valFilho}` },
                        heapDetails: {
                            validLen: lidos,
                            heapSize: n,
                            activeParent: i,
                            leftChild: esq < n ? esq : -1,
                            rightChild: dir < n ? dir : -1,
                            largest: i,
                            treeArrow: { from: i, to: maior, type: 'swap', label: `${valPai} ⇄ ${valFilho}` },
                            subphaseText: `Troca concluída! O nó [${i}] agora vale ${valFilho}.`
                        },
                        vars: { n_heap: n, pai_i: i, maior, 'buffer[]': `[${buf.join(', ')}]` }
                    });

                    if (2 * maior + 1 < n) {
                        simHeapify(n, maior, contextLabel);
                    }
                }
            }

            if (lidos === 1) {
                lockedFlags[0] = true;
                pushStep({
                    phaseId,
                    phaseLabel,
                    title: `Run #${runIdx} (HeapSort): Bloco unitário (n = 1) já está ordenado`,
                    description: `Como lidos = 1 (buffer[0] = ${buf[0]}), a árvore possui apenas a raiz e já é um Max-Heap ordenado.`,
                    cCall: `heapsort(buffer, 1); // Único elemento já ordenado`,
                    activeFunc: 'heapsort()',
                    codeLines: [29, 33],
                    macroNode: 'ram-sort',
                    readingChunk: runIdx,
                    processedCount: startIdx + lidos,
                    ramBuffer: buf,
                    ramStates: makeHeapStates(),
                    heapDetails: {
                        validLen: 1, heapSize: 1, activeParent: 0, leftChild: -1, rightChild: -1, largest: 0,
                        treeArrow: null,
                        subphaseText: `Bloco unitário (${buf[0]}) já está em sua posição final.`
                    },
                    vars: { lidos: 1, 'buffer[0]': buf[0] }
                });
            } else {
                // Etapa 1 do HeapSort: Construir Max-Heap (i = lidos/2 - 1 até 0)
                for (let i = Math.floor(lidos / 2) - 1; i >= 0; i--) {
                    simHeapify(lidos, i, 'Construindo Max-Heap');
                }

                // Etapa 2 do HeapSort: Extrair raiz (buffer[0]) e trocar com buffer[fim]
                for (let fim = lidos - 1; fim > 0; fim--) {
                    swaps++;
                    const maxVal = buf[0];
                    const lastVal = buf[fim];
                    buf[0] = lastVal;
                    buf[fim] = maxVal;
                    lockedFlags[fim] = true;

                    const ptrExtract = emptyPtrs();
                    ptrExtract[0].push('raiz(0)');
                    ptrExtract[fim].push(`fim(${fim})`);

                    pushStep({
                        phaseId,
                        phaseLabel,
                        title: `Run #${runIdx} (HeapSort): Extrai Raiz Máxima (${maxVal}) ➔ Posição Final [${fim}]`,
                        description: `No Max-Heap, o maior elemento está sempre na raiz buffer[0] (${maxVal}). Trocamos buffer[0] com buffer[${fim}] (${lastVal}) e travamos o índice ${fim} como ordenado!`,
                        cCall: `trocar(&buffer[0], &buffer[${fim}]); // Fixa ${maxVal} no índice ${fim}`,
                        activeFunc: 'heapsort()',
                        codeLines: [33, 34],
                        macroNode: 'ram-sort',
                        readingChunk: runIdx,
                        processedCount: startIdx + lidos,
                        ramBuffer: buf,
                        ramStates: makeHeapStates({ 0: 'swap', [fim]: 'sorted' }),
                        ramPointers: ptrExtract,
                        ramArrow: { from: 0, to: fim, type: 'swap', label: `Raiz ${maxVal} ➔ [${fim}]` },
                        heapDetails: {
                            validLen: lidos,
                            heapSize: fim,
                            activeParent: 0,
                            leftChild: -1,
                            rightChild: -1,
                            largest: fim,
                            treeArrow: { from: 0, to: fim, type: 'swap', label: `Extrai ${maxVal}` },
                            subphaseText: `Elemento ${maxVal} fixado em buffer[${fim}]! O tamanho do Heap diminui para ${fim}.`
                        },
                        vars: { fim, raiz_extraida: maxVal, novo_tam_heap: fim }
                    });

                    if (fim > 1) {
                        simHeapify(fim, 0, 'Reajustando Max-Heap');
                    }
                }
                lockedFlags[0] = true;
            }
        }

        // 3. Escrita do Bloco Ordenado na Run Temporária no Disco (fwrite)
        writes += lidos;
        runsDisk[runIdx].values = [...buf];
        runsDisk[runIdx].headIdx = -1;

        pushStep({
            phaseId,
            phaseLabel,
            title: `Run #${runIdx} Concluída: Gravando Bloco Ordenado em "run_${runIdx}.bin" (fwrite)`,
            description: `Os ${lidos} registros na RAM estão 100% ordenados: [${buf.join(', ')}]. Agora descarregamos para o Disco Secundário criando o arquivo temporário "run_${runIdx}.bin" com fwrite().`,
            cCall: `fwrite(buffer, sizeof(int), ${lidos}, f_run); // Grava run_${runIdx}.bin = [${buf.join(', ')}]`,
            note: `A Memória RAM agora fica livre para receber o próximo bloco do arquivo de entrada!`,
            activeFunc: 'gerarRuns()',
            codeLines: [49 + lineOffset, 50 + lineOffset, 52 + lineOffset, 53 + lineOffset, 57 + lineOffset],
            macroNode: 'runs',
            macroArrow: 'write-run',
            transferBottom: {
                active: true,
                direction: 'down',
                text: `fwrite(buffer, sizeof(int), ${lidos}, run_${runIdx}) ➔ [${buf.join(', ')}]`
            },
            readingChunk: -1,
            processedCount: startIdx + lidos,
            ramBuffer: buf,
            ramStates: Array.from({ length: mSize }, (_, idx) => idx < lidos ? 'sorted' : ''),
            activeRunIndex: runIdx,
            qsDetails: !isHeap ? {
                esq: 0, dir: lidos - 1, pivo: null, i: null, j: null,
                lessVals: buf, greaterVals: [],
                ruleText: `Run #${runIdx} ordenada na RAM e salva no disco em run_${runIdx}.bin!`
            } : null,
            heapDetails: isHeap ? {
                validLen: lidos, heapSize: 0, activeParent: -1, leftChild: -1, rightChild: -1, largest: -1,
                treeArrow: null,
                subphaseText: `Run #${runIdx} totalmente ordenada por HeapSort e salva em run_${runIdx}.bin!`
            } : null,
            vars: { num_runs: runIdx + 1, lidos, arquivo_gerado: `"run_${runIdx}.bin"`, 'run_dados': `[${buf.join(', ')}]` }
        });
    }

    // ============================================================================
    // FASE 2: INTERCALAÇÃO BALANCEADA DE K-CAMINHOS (K-WAY MERGE)
    // ============================================================================
    const mergePhaseId = 'merge';
    const mergePhaseLabel = `FASE 2: Intercalação (${numRuns}-Way Merge)`;

    for (let k = 0; k < numRuns; k++) {
        runsDisk[k].headIdx = 0;
    }
    reads += numRuns;

    const heads = runsDisk.map(r => r.values[0]);
    const active = runsDisk.map(r => r.values.length > 0);

    function buildMergeVars(baseObj) {
        const v = { ...baseObj };
        if (numRuns <= 6) {
            for (let k = 0; k < numRuns; k++) {
                v[`cabeca[${k}]`] = heads[k] !== null && heads[k] !== undefined ? heads[k] : 'EOF';
            }
        } else {
            v.runs_ativas = `${active.filter(Boolean).length} / ${numRuns}`;
            v['cabeca[0..K-1]'] = `[${heads.map(h => (h !== null ? h : 'EOF')).join(', ')}]`;
        }
        return v;
    }

    const runsNamesDesc = numRuns <= 3
        ? Array.from({ length: numRuns }, (_, k) => `"run_${k}.bin"`).join(', ')
        : `"run_0.bin" .. "run_${numRuns - 1}.bin" (${numRuns} Runs)`;

    pushStep({
        phaseId: mergePhaseId,
        phaseLabel: mergePhaseLabel,
        title: `Início da Fase 2 (${numRuns}-Way Merge): Lendo o 1º elemento de cada Run para a RAM`,
        description: `Abrimos simultaneamente ${runsNamesDesc}. Como cada Run já está ordenada internamente, carregamos apenas o 1º elemento (o menor) de cada Run para o vetor "cabeca[0..${numRuns - 1}]" na RAM!`,
        cCall: `for (k = 0; k < ${numRuns}; k++) fread(&cabeca[k], sizeof(int), 1, runs[k]);`,
        note: `Na intercalação mantemos apenas K = ${numRuns} ${numRuns === 1 ? 'inteiro' : 'inteiros'} de entrada na RAM por vez.`,
        activeFunc: 'intercalarRuns()',
        codeLines: [78 + lineOffset, 80 + lineOffset, 81 + lineOffset, 82 + lineOffset],
        macroNode: 'ram-merge',
        macroArrow: 'merge',
        transferBottom: {
            active: true,
            direction: 'up',
            text: `fread() inicial das ${numRuns} Runs ➔ cabeca[0..${numRuns - 1}] = [${heads.join(', ')}]`
        },
        processedCount: totalElements,
        ramMode: 'merge',
        mergeState: {
            heads: [...heads],
            active: [...active],
            winnerRun: -1,
            winnerVal: null,
            stepType: 'load',
            statusText: 'Primeiros elementos de cada Run carregados na RAM. Pronto para comparar!'
        },
        vars: buildMergeVars({ num_runs: numRuns, gravados_saida: 0 })
    });

    // Loop de Intercalação de todos os N elementos
    for (let outStep = 0; outStep < totalElements; outStep++) {
        let menorVal = Infinity;
        let winnerRun = -1;

        for (let k = 0; k < numRuns; k++) {
            if (active[k]) {
                comps++;
                if (winnerRun === -1 || heads[k] < menorVal) {
                    menorVal = heads[k];
                    winnerRun = k;
                }
            }
        }

        outputDisk.push(menorVal);
        writes++;

        const prevHeads = [...heads];
        const prevActive = [...active];

        runsDisk[winnerRun].headIdx++;
        let nextReadMsg = '';
        if (runsDisk[winnerRun].headIdx < runsDisk[winnerRun].values.length) {
            reads++;
            heads[winnerRun] = runsDisk[winnerRun].values[runsDisk[winnerRun].headIdx];
            nextReadMsg = `Em seguida, lemos o próximo valor de run_${winnerRun}.bin (${heads[winnerRun]}) para a RAM.`;
        } else {
            active[winnerRun] = false;
            heads[winnerRun] = null;
            nextReadMsg = `A partição run_${winnerRun}.bin chegou ao fim (EOF)!`;
        }

        pushStep({
            phaseId: mergePhaseId,
            phaseLabel: mergePhaseLabel,
            title: `Intercalação (${outStep + 1}/${totalElements}): Menor na RAM é ${menorVal} (vindo de run_${winnerRun}.bin)`,
            description: `Comparamos os valores ativos na RAM (${prevHeads.map((v, idx) => prevActive[idx] ? `run_${idx}: ${v}` : `run_${idx}: EOF`).join(' | ')}). O menor é ${menorVal} (da Run #${winnerRun}). Gravamos ${menorVal} em "saida.bin" com fwrite()! ${nextReadMsg}`,
            cCall: `fwrite(&menor_val, sizeof(int), 1, saida); // Gravou ${menorVal} de run_${winnerRun}.bin`,
            note: `Elementos já ordenados em saida.bin: ${outputDisk.length} de ${totalElements}.`,
            activeFunc: 'intercalarRuns()',
            codeLines: [93 + lineOffset, 94 + lineOffset, 95 + lineOffset, 99 + lineOffset, 100 + lineOffset, 101 + lineOffset],
            macroNode: 'output',
            macroArrow: 'write-out',
            transferBottom: {
                active: true,
                direction: 'down',
                text: `fwrite(&menor_val) ➔ Grava ${menorVal} em saida.bin | Atualiza run_${winnerRun}.bin`
            },
            processedCount: totalElements,
            ramMode: 'merge',
            activeRunIndex: winnerRun,
            justWrittenIdx: outputDisk.length - 1,
            mergeState: {
                heads: prevHeads,
                active: prevActive,
                winnerRun,
                winnerVal: menorVal,
                stepType: 'write',
                statusText: `Menor selecionado: ${menorVal} (Run #${winnerRun}) ➔ Gravado na posição [${outputDisk.length - 1}] de saida.bin`
            },
            vars: buildMergeVars({
                menor_val: menorVal,
                run_vencedora: winnerRun,
                gravados_saida: outputDisk.length
            })
        });
    }

    // PASSO FINAL: Ordenação Externa Concluída
    pushStep({
        phaseId: 'done',
        phaseLabel: 'CONCLUÍDO: Arquivo Ordenado no Disco',
        title: `Ordenação Externa Finalizada com Sucesso! (${isHeap ? 'HeapSort' : 'QuickSort'} + K-Way Merge)`,
        description: `Todas as ${numRuns} Runs chegaram ao fim (EOF) e foram fechadas/removidas. No main(), lemos "saida.bin" do Disco Secundário com todos os ${totalElements} registros em ordem crescente perfeita: [${outputDisk.join(', ')}], respeitando o limite de M = ${mSize} registros no buffer da RAM!`,
        cCall: `while (fread(&val, sizeof(int), 1, f_out) == 1) printf("%d ", val); // [${outputDisk.join(', ')}]`,
        note: `Resumo Final: ${reads} leituras de disco, ${writes} escritas em disco, ${comps} comparações e ${swaps} trocas na RAM.`,
        activeFunc: 'main()',
        codeLines: [134 + lineOffset, 136 + lineOffset, 138 + lineOffset, 139 + lineOffset],
        macroNode: 'output',
        processedCount: totalElements,
        ramMode: 'merge',
        mergeState: {
            heads: Array(numRuns).fill(null),
            active: Array(numRuns).fill(false),
            winnerRun: -1,
            winnerVal: 'FIM',
            stepType: 'done',
            statusText: 'Todas as Runs foram intercaladas! Arquivo saida.bin completo no disco.'
        },
        vars: {
            status: '"CONCLUIDO"',
            metodo_RAM: isHeap ? '"HeapSort"' : '"QuickSort"',
            M_buffer: mSize,
            total_ordenados: totalElements,
            leituras_disco: reads,
            escritas_disco: writes
        }
    });

    return allSteps;
}

/* ============================================================================
 * RENDERIZAÇÃO DOS COMPONENTES VISUAIS (BLOCOS, SETAS SVG, ÁRVORE HEAP, CÓDIGO)
 * ============================================================================ */
function updateDimensionLabels() {
    const totalElements = inputArray.length;
    const numRuns = Math.ceil(totalElements / ramSize);

    const legendRam = document.getElementById('legend-ram-label');
    if (legendRam) legendRam.textContent = `Memória RAM (M=${ramSize})`;

    const macroInputSub = document.getElementById('macro-input-sub');
    if (macroInputSub) macroInputSub.innerHTML = `<code>entrada.bin</code> (N=${totalElements})`;

    const macroReadLabel = document.getElementById('macro-read-label');
    if (macroReadLabel) macroReadLabel.innerHTML = `<code>fread()</code><br>Bloco M=${ramSize}`;

    const macroRunsSub = document.getElementById('macro-runs-sub');
    if (macroRunsSub) {
        macroRunsSub.innerHTML = numRuns === 1
            ? `<code>run_0.bin</code>`
            : `<code>run_0..run_${numRuns - 1}.bin</code>`;
    }

    const ramHeading = document.getElementById('ram-stage-heading');
    if (ramHeading) ramHeading.textContent = `Buffer Interno (Capacidade Máxima: M = ${ramSize} registros)`;

    const ramBufDecl = document.getElementById('ram-buffer-decl');
    if (ramBufDecl) ramBufDecl.textContent = `int buffer[${ramSize}]`;

    const mergeCabecaDecl = document.getElementById('merge-cabeca-decl');
    if (mergeCabecaDecl) mergeCabecaDecl.textContent = `int cabeca[${numRuns}]`;

    const runsHeading = document.getElementById('runs-stage-heading');
    if (runsHeading) {
        if (numRuns <= 4) {
            const tags = Array.from({ length: numRuns }, (_, k) => `<code>run_${k}.bin</code>`).join(', ');
            runsHeading.innerHTML = `Partições Ordenadas (Runs): ${tags}`;
        } else {
            runsHeading.innerHTML = `Partições Ordenadas (${numRuns} Runs): <code>run_0.bin</code> ... <code>run_${numRuns - 1}.bin</code>`;
        }
    }

    // Atualiza setas convergentes do SVG na visualização de Intercalação
    const mergeSvg = document.getElementById('merge-flow-svg');
    if (mergeSvg) {
        const arrowCount = Math.min(numRuns, 7);
        const paths = [];
        for (let idx = 0; idx < arrowCount; idx++) {
            const yStart = arrowCount === 1
                ? 90
                : Math.round(22 + idx * (136 / (arrowCount - 1)));
            if (Math.abs(yStart - 90) <= 2) {
                paths.push(`<path d="M 5 90 L 82 90" stroke="#38bdf8" stroke-width="2.2" fill="none" stroke-dasharray="4 3" marker-end="url(#m-arrow)"/>`);
            } else {
                paths.push(`<path d="M 5 ${yStart} C 45 ${yStart}, 45 90, 82 90" stroke="#38bdf8" stroke-width="2.2" fill="none" stroke-dasharray="4 3" marker-end="url(#m-arrow)"/>`);
            }
        }
        mergeSvg.innerHTML = `
            <defs>
                <marker id="m-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
                </marker>
            </defs>
            ${paths.join('')}
        `;
    }
}

function renderCodePanel() {
    const codeLines = getCodeLinesForMethod(currentMethod, inputArray, ramSize);
    const viewer = document.getElementById('code-viewer');
    const filenameLabel = document.getElementById('code-filename-label');
    if (filenameLabel) {
        filenameLabel.textContent = getExportFilename(currentMethod);
    }

    viewer.innerHTML = codeLines.map((line, index) => {
        const lineNum = index + 1;
        return `
            <div class="code-line" id="code-line-${lineNum}">
                <span class="line-num">${lineNum}</span>
                <span class="line-marker" id="code-marker-${lineNum}"></span>
                <span class="line-text">${highlightCSyntax(line)}</span>
            </div>
        `;
    }).join('');
}

function highlightCSyntax(line) {
    const escaped = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const tokenRegex = /(\/\*[\s\S]*?\*\/)|("[^"]*")|(#include|#define)|\b(void|int|char|const|if|else|for|while|return|sizeof|break|FILE|NULL)\b|\b(main|quicksort|particionar|heapsort|heapify|trocar|gerarRuns|intercalarRuns|fopen|fread|fwrite|fclose|malloc|free|sprintf|printf|perror|remove)\b|\b(\d+)\b/g;

    return escaped.replace(tokenRegex, (match, cmt, str, pre, kw, fn, num) => {
        if (cmt) return `<span class="tok-cmt">${cmt}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (pre || kw) return `<span class="tok-kw">${match}</span>`;
        if (fn) return `<span class="tok-fn">${fn}</span>`;
        if (num) return `<span class="tok-num">${num}</span>`;
        return match;
    });
}

function renderPhasePills() {
    const numRuns = Math.ceil(inputArray.length / ramSize);
    const phases = [{ id: 'init', label: '0. Início' }];
    for (let r = 0; r < numRuns; r++) {
        phases.push({ id: `run${r}`, label: `${r + 1}. Run #${r}` });
    }
    phases.push({ id: 'merge', label: `${numRuns + 1}. Intercalação (Merge)` });
    phases.push({ id: 'done', label: `${numRuns + 2}. Concluído` });

    const container = document.getElementById('phase-pills');
    const currentPhaseId = steps[currentStepIndex]?.phaseId || 'init';

    container.innerHTML = phases.map(p => {
        const firstStepIdx = steps.findIndex(s => s.phaseId === p.id);
        const isActive = p.id === currentPhaseId;
        return `
            <button class="phase-pill ${isActive ? 'active' : ''}" onclick="goToStep(${Math.max(0, firstStepIdx)})">
                ${p.label}
            </button>
        `;
    }).join('');
}

function renderCurrentStep() {
    const step = steps[currentStepIndex];
    if (!step) return;

    updateDimensionLabels();

    // 1. Atualiza Barra de Progresso e Botões
    document.getElementById('step-counter-badge').textContent = `PASSO ${currentStepIndex + 1} / ${steps.length}`;
    document.getElementById('phase-badge').textContent = step.phaseLabel;
    const pct = ((currentStepIndex + 1) / steps.length) * 100;
    document.getElementById('progress-fill').style.width = `${pct}%`;

    document.getElementById('btn-reset').disabled = (currentStepIndex === 0);
    document.getElementById('btn-prev').disabled = (currentStepIndex === 0);
    document.getElementById('btn-next').disabled = (currentStepIndex === steps.length - 1);
    document.getElementById('btn-next-phase').disabled = (currentStepIndex === steps.length - 1);

    renderPhasePills();

    // 2. Atualiza Roteiro de Explicação (Speaker Banner)
    document.getElementById('step-title').textContent = step.title;
    document.getElementById('step-description').textContent = step.description;
    document.getElementById('step-c-call').textContent = step.cCall;
    document.getElementById('step-complexity-note').textContent = step.note;

    // 3. Atualiza Esquema Macro em Blocos e Setas (Topo)
    document.getElementById('macro-ram-method-label').innerHTML =
        currentMethod === 'heapsort' ? '<code>heapsort()</code>' : '<code>quicksort()</code>';

    const macroNodes = ['input', 'ram-sort', 'runs', 'ram-merge', 'output'];
    macroNodes.forEach(n => {
        const el = document.getElementById(`macro-node-${n}`);
        if (el) el.classList.toggle('active-node', step.macroNode === n);
    });

    const macroArrows = ['read', 'write-run', 'merge', 'write-out'];
    macroArrows.forEach(a => {
        const el = document.getElementById(`macro-arrow-${a}`);
        if (el) el.classList.toggle('active-arrow', step.macroArrow === a);
    });

    // 4. Atualiza Setas de Transferência (Disco <-> RAM)
    const topTrans = document.getElementById('transfer-arrow-top');
    topTrans.classList.toggle('active-transfer', !!step.transferTop?.active);
    document.getElementById('transfer-top-label').innerHTML = step.transferTop?.text || '';

    const botTrans = document.getElementById('transfer-arrow-bottom');
    botTrans.classList.toggle('active-transfer', !!step.transferBottom?.active);
    document.getElementById('transfer-bottom-label').innerHTML = step.transferBottom?.text || '';
    const arrowChar = step.transferBottom?.direction === 'up' ? '⬆' : '⬇';
    document.getElementById('transfer-bot-arrow-left').textContent = arrowChar;
    document.getElementById('transfer-bot-arrow-right').textContent = arrowChar;

    // 5. Renderiza Bloco A: Disco de Entrada (entrada.bin)
    renderInputDisk(step);

    // 6. Renderiza Bloco B: Memória Principal (RAM)
    renderRamStage(step);

    // 7. Renderiza Bloco C: Runs Temporárias e Arquivo Final no Disco
    renderRunsAndOutputDisk(step);

    // 8. Renderiza Métricas, Variáveis em C e Destaque de Linha no Código
    renderInspectorAndCode(step);
}

function renderInputDisk(step) {
    const totalElements = inputArray.length;
    const numRuns = Math.ceil(totalElements / ramSize);
    const metaEl = document.getElementById('input-disk-meta');
    if (metaEl) {
        const exactMultiple = (totalElements % ramSize === 0);
        metaEl.textContent = exactMultiple
            ? `${totalElements} registros (${numRuns} ${numRuns === 1 ? 'bloco' : 'blocos'} de M=${ramSize})`
            : `${totalElements} registros (${numRuns} blocos de até M=${ramSize})`;
    }

    const container = document.getElementById('input-file-blocks');
    const chunksHtml = [];

    for (let c = 0; c < numRuns; c++) {
        const isReadingNow = (step.inputDisk.readingChunk === c);
        const start = c * ramSize;
        const end = Math.min(start + ramSize, totalElements);
        const chunkLen = end - start;
        let cellsHtml = '';

        for (let idx = start; idx < end; idx++) {
            const val = inputArray[idx];
            const isProcessed = idx < step.inputDisk.processedCount && !isReadingNow;
            const cellClass = isReadingNow
                ? 'cell-read-active'
                : (isProcessed ? 'cell-processed' : '');

            cellsHtml += `
                <div class="tape-cell ${cellClass}">
                    <span class="cell-idx">[${idx}]</span>
                    ${val}
                </div>
            `;
        }

        const cols = Math.min(chunkLen, 6);
        chunksHtml.push(`
            <div class="disk-chunk-group ${isReadingNow ? 'reading-now' : ''}">
                <div class="chunk-label">
                    <span>Bloco #${c} (${chunkLen === ramSize ? `M=${ramSize}` : `lidos=${chunkLen}`})</span>
                    <span>${isReadingNow ? '⚡ Lendo fread()' : (start < step.inputDisk.processedCount ? '✓ Lido' : 'No Disco')}</span>
                </div>
                <div class="chunk-cells" style="grid-template-columns: repeat(${cols}, minmax(34px, 1fr));">${cellsHtml}</div>
            </div>
        `);
    }

    container.innerHTML = chunksHtml.join('');
}

function renderRamStage(step) {
    const sortView = document.getElementById('ram-sort-view');
    const mergeView = document.getElementById('ram-merge-view');
    const statusBadge = document.getElementById('ram-status-badge');

    if (step.ramMode === 'merge') {
        sortView.classList.add('hidden');
        mergeView.classList.remove('hidden');
        statusBadge.textContent = `Modo Intercalação K-Way (1 buffer por Run)`;
        renderRamMergeView(step);
        return;
    }

    sortView.classList.remove('hidden');
    mergeView.classList.add('hidden');
    statusBadge.textContent = currentMethod === 'heapsort'
        ? `Ordenação Interna: HeapSort (M = ${ramSize})`
        : `Ordenação Interna: QuickSort (M = ${ramSize})`;

    // Renderiza as M células do buffer[0..M-1] na RAM
    const cellsContainer = document.getElementById('ram-cells-container');
    const ptrContainer = document.getElementById('ram-pointers-container');

    cellsContainer.style.gridTemplateColumns = `repeat(${ramSize}, minmax(0, 1fr))`;
    ptrContainer.style.gridTemplateColumns = `repeat(${ramSize}, minmax(0, 1fr))`;

    cellsContainer.classList.toggle('ram-compact', ramSize >= 6 && ramSize < 10);
    cellsContainer.classList.toggle('ram-ultra-compact', ramSize >= 10);
    ptrContainer.classList.toggle('ram-compact', ramSize >= 6);

    const shortIdxLabel = ramSize >= 7;

    cellsContainer.innerHTML = step.ramBuffer.map((val, idx) => {
        const isEmpty = (val === null || val === undefined);
        const st = step.ramStates[idx] ? `state-${step.ramStates[idx]}` : '';
        const addr = '0x' + (0x100 + idx * 4).toString(16).toUpperCase();
        return `
            <div class="ram-cell ${isEmpty ? 'empty-cell' : st}">
                <span class="ram-addr">${addr}</span>
                <span class="ram-val">${isEmpty ? '—' : val}</span>
                <span class="ram-idx">${shortIdxLabel ? `[${idx}]` : `buffer[${idx}]`}</span>
            </div>
        `;
    }).join('');

    // Renderiza Ponteiros abaixo de buffer[0..M-1]
    ptrContainer.innerHTML = step.ramPointers.map(tags => {
        if (!tags || tags.length === 0) return `<div class="pointer-slot"></div>`;
        const badges = tags.map(t => {
            let cls = 'ptr-i';
            if (t.includes('pivô') || t.includes('pai') || t.includes('raiz')) cls = 'ptr-pivot';
            else if (t.includes('j') || t.includes('esq') || t.includes('dir')) cls = 'ptr-j';
            else if (t.includes('trocado') || t.includes('fim')) cls = 'ptr-heap';
            return `<span class="ptr-tag ${cls}">▲ ${t}</span>`;
        }).join('');
        return `<div class="pointer-slot">${badges}</div>`;
    }).join('');

    // Renderiza Seta Curva SVG de Comparação ou Troca acima de buffer[0..M-1]
    renderRamVectorArrow(step.ramArrow);

    // Renderiza Painel Direito da RAM: Partição QuickSort OU Árvore Binária do HeapSort
    const methodTitle = document.getElementById('method-visual-title');
    const methodCanvas = document.getElementById('method-visual-canvas');
    const rangePill = document.getElementById('ram-partition-range');

    if (currentMethod === 'quicksort') {
        methodTitle.textContent = '⚡ Esquema de Particionamento (QuickSort na RAM)';
        const qs = step.qsDetails;
        if (!qs) {
            rangePill.textContent = 'Aguardando bloco...';
            methodCanvas.innerHTML = `<div class="qs-rule-card">Carregue um bloco do disco na RAM para visualizar o particionamento do QuickSort.</div>`;
        } else {
            rangePill.textContent = `Partição Ativa: [${qs.esq}..${qs.dir}]`;
            methodCanvas.innerHTML = `
                <div class="qs-partition-box">
                    <div class="qs-zones-diagram">
                        <div class="qs-zone qs-zone-less">
                            <span class="qs-zone-title">Menores/Iguais (≤ Pivô)</span>
                            <div class="qs-zone-vals">${qs.lessVals.length ? qs.lessVals.join(', ') : '∅'}</div>
                            <small>Índices [esq .. i]</small>
                        </div>
                        <div class="qs-zone qs-zone-greater">
                            <span class="qs-zone-title">Maiores (&gt; Pivô)</span>
                            <div class="qs-zone-vals">${qs.greaterVals.length ? qs.greaterVals.join(', ') : '∅'}</div>
                            <small>Índices [i+1 .. j]</small>
                        </div>
                        <div class="qs-zone qs-zone-pivot">
                            <span class="qs-zone-title">Pivô Atual</span>
                            <div class="qs-zone-vals">${qs.pivo !== null ? qs.pivo : '—'}</div>
                            <small>buffer[${qs.dir}]</small>
                        </div>
                    </div>
                    <div class="qs-rule-card">
                        <strong>Passo no QuickSort:</strong> ${qs.ruleText}
                    </div>
                </div>
            `;
        }
    } else {
        methodTitle.textContent = '🌳 Árvore Binária do Max-Heap (HeapSort na RAM)';
        const hd = step.heapDetails;
        rangePill.textContent = hd ? `Tamanho do Heap: n = ${hd.heapSize}` : 'Max-Heap';
        renderHeapTreeSVG(methodCanvas, step.ramBuffer, step.ramStates, hd);
    }
}

function renderRamVectorArrow(arrow) {
    const svg = document.getElementById('ram-arrows-svg');
    if (!arrow || arrow.from === arrow.to || arrow.from < 0 || arrow.to < 0) {
        svg.innerHTML = '';
        return;
    }

    const colW = 460 / ramSize;
    const x1 = (arrow.from + 0.5) * colW;
    const x2 = (arrow.to + 0.5) * colW;
    const midX = (x1 + x2) / 2;
    const boxW = 116;
    const clampedBoxX = Math.max(2, Math.min(458 - boxW, midX - boxW / 2));
    const labelCenterX = clampedBoxX + boxW / 2;
    const color = arrow.type === 'swap' ? '#fb7185' : '#facc15';

    svg.innerHTML = `
        <defs>
            <marker id="vec-arrow-end" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="${color}"/>
            </marker>
            <marker id="vec-arrow-start" viewBox="0 0 10 10" refX="3" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 10 1 L 0 5 L 10 9 z" fill="${color}"/>
            </marker>
        </defs>
        <path d="M ${x1} 62 Q ${midX} 6 ${x2} 62"
              fill="none"
              stroke="${color}"
              stroke-width="2.8"
              ${arrow.type === 'compare' ? 'stroke-dasharray="5 3"' : ''}
              ${arrow.type === 'swap' ? 'marker-start="url(#vec-arrow-start)"' : ''}
              marker-end="url(#vec-arrow-end)" />
        <rect x="${clampedBoxX}" y="2" width="${boxW}" height="20" rx="10" fill="#090d16" stroke="${color}" stroke-width="1.2"/>
        <text x="${labelCenterX}" y="15" text-anchor="middle" fill="${color}" font-size="11" font-weight="bold" font-family="monospace">
            ${arrow.label}
        </text>
    `;
}

function renderHeapTreeSVG(container, buffer, states, hd) {
    if (!buffer || buffer[0] === null || buffer[0] === undefined) {
        container.innerHTML = `<div class="qs-rule-card">Aguardando leitura do bloco para montar a árvore Max-Heap.</div>`;
        return;
    }

    const validCount = (hd && hd.validLen)
        ? hd.validLen
        : buffer.filter(v => v !== null && v !== undefined).length;

    const levels = Math.floor(Math.log2(Math.max(1, validCount))) + 1;
    const svgW = 380;
    const svgH = Math.max(185, levels * 52 + 16);
    const nodeRadius = validCount > 7 ? (validCount > 12 ? 12 : 14) : 19;
    const fontSize = validCount > 7 ? (validCount > 12 ? 10 : 11) : 13;

    const nodes = [];
    for (let idx = 0; idx < validCount; idx++) {
        const depth = Math.floor(Math.log2(idx + 1));
        const posInLevel = idx - ((1 << depth) - 1);
        const nodesInFullLevel = 1 << depth;
        const x = ((posInLevel + 0.5) / nodesInFullLevel) * (svgW - 24) + 12;
        const y = levels === 1
            ? svgH / 2
            : 26 + depth * ((svgH - 52) / (levels - 1));
        nodes.push({ idx, x, y });
    }

    const edges = [];
    for (let idx = 0; idx < validCount; idx++) {
        const left = 2 * idx + 1;
        const right = 2 * idx + 2;
        if (left < validCount) edges.push({ from: idx, to: left });
        if (right < validCount) edges.push({ from: idx, to: right });
    }

    const heapSize = hd ? hd.heapSize : validCount;

    const edgesSvg = edges.map(e => {
        const n1 = nodes[e.from];
        const n2 = nodes[e.to];
        const inHeap = e.to < heapSize;
        const strokeColor = inHeap ? '#475569' : '#1e293b';
        return `
            <line x1="${n1.x}" y1="${n1.y}" x2="${n2.x}" y2="${n2.y}"
                  stroke="${strokeColor}" stroke-width="2.1"
                  ${!inHeap ? 'stroke-dasharray="4 4"' : ''} />
        `;
    }).join('');

    let actionArrowSvg = '';
    if (hd && hd.treeArrow) {
        const nFrom = nodes[hd.treeArrow.from];
        const nTo = nodes[hd.treeArrow.to];
        if (nFrom && nTo) {
            const c = hd.treeArrow.type === 'swap' ? '#fb7185' : '#facc15';
            const rawMidX = (nFrom.x + nTo.x) / 2 + 22;
            const midX = Math.max(46, Math.min(svgW - 46, rawMidX));
            const midY = Math.max(16, (nFrom.y + nTo.y) / 2 - 10);
            actionArrowSvg = `
                <defs>
                    <marker id="tree-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="${c}"/>
                    </marker>
                </defs>
                <path d="M ${nFrom.x} ${nFrom.y} Q ${midX} ${midY} ${nTo.x} ${nTo.y}"
                      fill="none" stroke="${c}" stroke-width="2.8" marker-end="url(#tree-arr)"/>
                <rect x="${midX - 44}" y="${midY - 12}" width="88" height="18" rx="6" fill="#090d16" stroke="${c}"/>
                <text x="${midX}" y="${midY}" text-anchor="middle" fill="${c}" font-size="10" font-weight="bold">
                    ${hd.treeArrow.label}
                </text>
            `;
        }
    }

    const showSideIdx = validCount <= 10;
    const nodesSvg = nodes.map(n => {
        const val = buffer[n.idx];
        const st = states[n.idx];
        let fill = '#1e293b';
        let stroke = '#38bdf8';

        if (st === 'pivot') { fill = '#4c1d95'; stroke = '#c084fc'; }
        else if (st === 'compare') { fill = '#713f12'; stroke = '#facc15'; }
        else if (st === 'swap') { fill = '#881337'; stroke = '#fb7185'; }
        else if (st === 'sorted') { fill = '#064e3b'; stroke = '#34d399'; }

        const idxTag = showSideIdx
            ? `<text x="${n.x + nodeRadius + 4}" y="${n.y + 4}" fill="#94a3b8" font-size="9.5" font-family="monospace">[${n.idx}]</text>`
            : `<text x="${n.x}" y="${n.y + nodeRadius + 10}" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-family="monospace">[${n.idx}]</text>`;

        return `
            <g>
                <circle cx="${n.x}" cy="${n.y}" r="${nodeRadius}" fill="${fill}" stroke="${stroke}" stroke-width="2.3"/>
                <text x="${n.x}" y="${n.y + 4}" text-anchor="middle" fill="#ffffff" font-size="${fontSize}" font-weight="bold">
                    ${val}
                </text>
                ${idxTag}
            </g>
        `;
    }).join('');

    container.innerHTML = `
        <svg width="100%" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
            ${edgesSvg}
            ${actionArrowSvg}
            ${nodesSvg}
        </svg>
        <div class="qs-rule-card" style="width:100%; margin-top:4px;">
            <strong>Max-Heap:</strong> ${hd ? hd.subphaseText : ''}
        </div>
    `;
}

function renderRamMergeView(step) {
    const ms = step.mergeState;
    if (!ms) return;

    const inputsContainer = document.getElementById('merge-ram-inputs');
    inputsContainer.innerHTML = ms.heads.map((_, k) => {
        const isAct = ms.active[k];
        const isWin = (ms.winnerRun === k);
        const val = isAct && ms.heads[k] !== null && ms.heads[k] !== undefined ? ms.heads[k] : 'EOF (Fim)';
        return `
            <div class="merge-input-slot ${isWin ? 'winner-slot' : ''} ${!isAct ? 'eof-slot' : ''}">
                <span><code>cabeca[${k}]</code> (<code>run_${k}.bin</code>)</span>
                <strong>${val} ${isWin ? '🏆 Menor!' : ''}</strong>
            </div>
        `;
    }).join('');

    const winnerBox = document.getElementById('merge-winner-box');
    if (ms.winnerVal !== null && ms.winnerRun !== -1) {
        winnerBox.innerHTML = `
            <span style="font-size:0.74rem; color:#94a3b8;">Menor valor selecionado:</span>
            <div class="winner-big-val">${ms.winnerVal}</div>
            <small style="color:#38bdf8;">Vencedora: <code>run_${ms.winnerRun}.bin</code></small>
        `;
    } else {
        winnerBox.innerHTML = `
            <span style="font-size:0.8rem; color:#cbd5e1;">${ms.statusText}</span>
        `;
    }

    const lastWrittenBox = document.getElementById('merge-last-written');
    if (step.justWrittenIdx >= 0) {
        const writtenVal = step.outputDisk[step.justWrittenIdx];
        lastWrittenBox.innerHTML = `
            <span style="font-size:0.72rem; color:#a7f3d0;">Gravado em <code>saida.bin[${step.justWrittenIdx}]</code>:</span>
            <strong style="font-size:1.5rem; color:#fff;">${writtenVal}</strong>
        `;
    } else {
        lastWrittenBox.innerHTML = `<span style="font-size:0.76rem; color:#94a3b8;">Aguardando escrita...</span>`;
    }
}

function renderRunsAndOutputDisk(step) {
    const totalElements = inputArray.length;

    // Renderiza as K Runs Temporárias
    const runsContainer = document.getElementById('runs-container');
    runsContainer.innerHTML = step.runsDisk.map((run, k) => {
        const isCurrentRun = (step.activeRunIndex === k);
        const expectedLen = Math.max(1, Math.min(ramSize, totalElements - k * ramSize));
        const cols = Math.min(expectedLen, 8);

        const cellsHtml = Array.from({ length: expectedLen }, (_, idx) => {
            const val = run.values[idx];
            if (val === undefined) {
                return `<div class="run-cell empty-run-cell">—</div>`;
            }
            let cellCls = '';
            if (step.ramMode === 'merge') {
                if (idx === run.headIdx) cellCls = 'run-head-cell';
                else if (run.headIdx > idx) cellCls = 'run-consumed-cell';
            }
            return `<div class="run-cell ${cellCls}" title="run_${k}.bin[${idx}]">${val}</div>`;
        }).join('');

        return `
            <div class="run-row ${isCurrentRun ? 'active-run-row' : ''}">
                <span class="run-title-badge">🗂️ run_${k}.bin</span>
                <div class="run-cells" style="grid-template-columns: repeat(${cols}, minmax(30px, 1fr));">${cellsHtml}</div>
            </div>
        `;
    }).join('');

    // Renderiza o Arquivo Final Ordenado (saida.bin)
    const outContainer = document.getElementById('output-file-blocks');
    document.getElementById('output-progress-meta').textContent = `${step.outputDisk.length} / ${totalElements} gravados`;

    const outCells = [];
    for (let i = 0; i < totalElements; i++) {
        const val = step.outputDisk[i];
        const isJustWritten = (i === step.justWrittenIdx);
        if (val !== undefined) {
            outCells.push(`
                <div class="output-cell ${isJustWritten ? 'just-written' : ''}">
                    <span class="out-idx">[${i}]</span>
                    ${val}
                </div>
            `);
        } else {
            outCells.push(`
                <div class="output-cell empty-out-cell">
                    <span class="out-idx">[${i}]</span>
                    —
                </div>
            `);
        }
    }
    outContainer.innerHTML = outCells.join('');
}

function renderInspectorAndCode(step) {
    document.getElementById('active-func-badge').textContent = step.activeFunc;
    document.getElementById('metric-reads').textContent = step.metrics.reads;
    document.getElementById('metric-writes').textContent = step.metrics.writes;
    document.getElementById('metric-comps').textContent = step.metrics.comps;
    document.getElementById('metric-swaps').textContent = step.metrics.swaps;

    const varsGrid = document.getElementById('vars-watch-grid');
    const entries = Object.entries(step.vars || {});
    varsGrid.innerHTML = entries.map(([k, v]) => `
        <div class="var-chip">
            <span class="var-name">${k}</span>
            <span class="var-val">${v}</span>
        </div>
    `).join('');

    // Destaca linhas ativas no código C
    const allCodeLines = document.querySelectorAll('.code-line');
    allCodeLines.forEach(el => el.classList.remove('active-code-line'));
    const allMarkers = document.querySelectorAll('.line-marker');
    allMarkers.forEach(el => { el.textContent = ''; });

    let firstHighlightedEl = null;
    (step.codeLines || []).forEach(lineNum => {
        const lineEl = document.getElementById(`code-line-${lineNum}`);
        const markerEl = document.getElementById(`code-marker-${lineNum}`);
        if (lineEl) {
            lineEl.classList.add('active-code-line');
            if (!firstHighlightedEl) firstHighlightedEl = lineEl;
        }
        if (markerEl) {
            markerEl.textContent = '▶';
        }
    });

    if (firstHighlightedEl) {
        const viewer = document.getElementById('code-viewer');
        const targetTop = firstHighlightedEl.offsetTop - viewer.offsetTop - (viewer.clientHeight / 2) + 24;
        viewer.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
}

/* ============================================================================
 * CONTROLES DE NAVEGAÇÃO E ALTERNÂNCIA DE MÉTODO (QUICKSORT <-> HEAPSORT)
 * ============================================================================ */
function nextStep() {
    if (currentStepIndex < steps.length - 1) {
        currentStepIndex++;
        renderCurrentStep();
    }
}

function prevStep() {
    if (currentStepIndex > 0) {
        currentStepIndex--;
        renderCurrentStep();
    }
}

function goToStep(index) {
    if (index >= 0 && index < steps.length) {
        currentStepIndex = index;
        renderCurrentStep();
    }
}

function nextPhase() {
    const currentPhase = steps[currentStepIndex]?.phaseId;
    for (let i = currentStepIndex + 1; i < steps.length; i++) {
        if (steps[i].phaseId !== currentPhase) {
            currentStepIndex = i;
            renderCurrentStep();
            return;
        }
    }
    goToStep(steps.length - 1);
}

function switchMethod(newMethod) {
    if (newMethod === currentMethod) return;

    const prevPhaseId = steps[currentStepIndex]?.phaseId || 'init';
    currentMethod = newMethod;

    document.getElementById('btn-mode-quicksort').classList.toggle('active', currentMethod === 'quicksort');
    document.getElementById('btn-mode-heapsort').classList.toggle('active', currentMethod === 'heapsort');

    renderCodePanel();
    steps = generateSimulationSteps(inputArray, currentMethod, ramSize);

    const matchingIdx = steps.findIndex(s => s.phaseId === prevPhaseId);
    currentStepIndex = matchingIdx !== -1 ? matchingIdx : 0;
    renderCurrentStep();
}

/* ============================================================================
 * MODAL DE CONFIGURAÇÃO (TAMANHO DO BUFFER M, TOTAL DE ELEMENTOS N E VALORES)
 * ============================================================================ */
function parseInputNumbers(rawText) {
    return rawText
        .split(/[\s,;]+/)
        .map(s => parseInt(s.trim(), 10))
        .filter(n => !Number.isNaN(n));
}

function toggleConfigModal() {
    const modal = document.getElementById('config-modal');
    const willOpen = modal.classList.contains('hidden');
    if (willOpen) {
        document.getElementById('config-ram-size').value = ramSize;
        document.getElementById('config-total-elements').value = inputArray.length;
        document.getElementById('custom-array-input').value = inputArray.join(', ');
        updateConfigSummary();
    }
    modal.classList.toggle('hidden');
}

function toggleCompareModal() {
    document.getElementById('compare-modal').classList.toggle('hidden');
}

function onConfigDimensionsChange(changedField) {
    const totalInput = document.getElementById('config-total-elements');
    const arrayInput = document.getElementById('custom-array-input');

    if (changedField === 'total') {
        const targetN = parseInt(totalInput.value, 10);
        if (!Number.isNaN(targetN) && targetN >= MIN_TOTAL_ELEMENTS && targetN <= MAX_TOTAL_ELEMENTS) {
            const currentNums = parseInputNumbers(arrayInput.value);
            if (currentNums.length > targetN) {
                arrayInput.value = currentNums.slice(0, targetN).join(', ');
            } else if (currentNums.length < targetN) {
                const extras = Array.from(
                    { length: targetN - currentNums.length },
                    () => Math.floor(Math.random() * 90) + 10
                );
                arrayInput.value = [...currentNums, ...extras].join(', ');
            }
        }
    }

    updateConfigSummary();
}

function updateConfigSummary() {
    const ramEl = document.getElementById('config-ram-size');
    const totalEl = document.getElementById('config-total-elements');
    const arrayEl = document.getElementById('custom-array-input');
    const summaryBox = document.getElementById('config-summary-box');
    const counterBadge = document.getElementById('config-elements-counter');

    if (!ramEl || !totalEl || !arrayEl || !summaryBox || !counterBadge) return;

    const mVal = parseInt(ramEl.value, 10);
    const nVal = parseInt(totalEl.value, 10);
    const parsedNums = parseInputNumbers(arrayEl.value);

    const validM = !Number.isNaN(mVal) && mVal >= MIN_RAM_SIZE && mVal <= MAX_RAM_SIZE;
    const validN = !Number.isNaN(nVal) && nVal >= MIN_TOTAL_ELEMENTS && nVal <= MAX_TOTAL_ELEMENTS;

    counterBadge.textContent = `${parsedNums.length} / ${validN ? nVal : '?'} elementos`;
    counterBadge.classList.toggle('counter-mismatch', !validN || parsedNums.length !== nVal);

    if (!validM || !validN) {
        summaryBox.innerHTML = `⚠️ Informe um Buffer RAM entre <strong>${MIN_RAM_SIZE} e ${MAX_RAM_SIZE}</strong> e Total de Elementos entre <strong>${MIN_TOTAL_ELEMENTS} e ${MAX_TOTAL_ELEMENTS}</strong>.`;
        return;
    }

    const kRuns = Math.ceil(nVal / mVal);
    const fullBlocks = Math.floor(nVal / mVal);
    const rem = nVal % mVal;
    const blocksDetail = rem === 0
        ? `${kRuns} ${kRuns === 1 ? 'bloco completo' : 'blocos completos'} de ${mVal}`
        : `${fullBlocks} ${fullBlocks === 1 ? 'bloco' : 'blocos'} de ${mVal} + 1 bloco final de ${rem}`;

    const singleRunNote = mVal >= nVal
        ? ' <em>(Nota: como M ≥ N, todos os dados cabem na RAM em uma única Run)</em>'
        : '';

    summaryBox.innerHTML = `📊 Com <strong>N = ${nVal}</strong> no disco e buffer <strong>M = ${mVal}</strong> na RAM ➔ Serão geradas <strong>K = ${kRuns} ${kRuns === 1 ? 'Run' : 'Runs'}</strong> (${blocksDetail}).${singleRunNote}`;
}

function applyPresetConfig(presetRam, presetArr) {
    document.getElementById('config-ram-size').value = presetRam;
    document.getElementById('config-total-elements').value = presetArr.length;
    document.getElementById('custom-array-input').value = presetArr.join(', ');
    updateConfigSummary();
}

function getDesiredModalLength() {
    const rawN = parseInt(document.getElementById('config-total-elements').value, 10);
    if (!Number.isNaN(rawN)) {
        return Math.max(MIN_TOTAL_ELEMENTS, Math.min(MAX_TOTAL_ELEMENTS, rawN));
    }
    return inputArray.length;
}

function generateReversePreset() {
    const len = getDesiredModalLength();
    document.getElementById('config-total-elements').value = len;
    const stepGap = Math.max(2, Math.floor(90 / len));
    const startVal = 10 + len * stepGap;
    const arr = Array.from({ length: len }, (_, idx) => startVal - idx * stepGap);
    document.getElementById('custom-array-input').value = arr.join(', ');
    updateConfigSummary();
}

function generateRandomPreset() {
    const len = getDesiredModalLength();
    document.getElementById('config-total-elements').value = len;
    const arr = Array.from({ length: len }, () => Math.floor(Math.random() * 90) + 10);
    document.getElementById('custom-array-input').value = arr.join(', ');
    updateConfigSummary();
}

function applyCustomData() {
    const newRam = parseInt(document.getElementById('config-ram-size').value, 10);
    const newTotal = parseInt(document.getElementById('config-total-elements').value, 10);

    if (Number.isNaN(newRam) || newRam < MIN_RAM_SIZE || newRam > MAX_RAM_SIZE) {
        alert(`O tamanho do buffer na RAM (M) deve estar entre ${MIN_RAM_SIZE} e ${MAX_RAM_SIZE}.`);
        return;
    }

    if (Number.isNaN(newTotal) || newTotal < MIN_TOTAL_ELEMENTS || newTotal > MAX_TOTAL_ELEMENTS) {
        alert(`O total de elementos no disco (N) deve estar entre ${MIN_TOTAL_ELEMENTS} e ${MAX_TOTAL_ELEMENTS}.`);
        return;
    }

    const parsed = parseInputNumbers(document.getElementById('custom-array-input').value);

    if (parsed.length !== newTotal) {
        alert(`A lista contém ${parsed.length} números, mas o Total de Elementos (N) está configurado para ${newTotal}. Ajuste os valores ou altere o campo N para ${parsed.length}.`);
        return;
    }

    ramSize = newRam;
    inputArray = parsed;
    toggleConfigModal();
    renderCodePanel();
    steps = generateSimulationSteps(inputArray, currentMethod, ramSize);
    currentStepIndex = 0;
    renderCurrentStep();
}

/* ============================================================================
 * EXPORTAÇÃO E CÓPIA DOS CÓDIGOS EM C
 * ============================================================================ */
function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
        ok = document.execCommand('copy');
    } catch (_) {
        ok = false;
    }
    document.body.removeChild(ta);
    return ok;
}

function showButtonFeedback(btnId, msg) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const oldText = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = oldText;
    btn.textContent = msg;
    setTimeout(() => { btn.textContent = oldText; }, 1800);
}

function copyCurrentCode() {
    const codeText = getCodeLinesForMethod(currentMethod, inputArray, ramSize).join('\n') + '\n';
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(codeText)
            .then(() => showButtonFeedback('btn-copy-code', '✅ Código Copiado!'))
            .catch(() => {
                if (fallbackCopyText(codeText)) showButtonFeedback('btn-copy-code', '✅ Código Copiado!');
            });
    } else if (fallbackCopyText(codeText)) {
        showButtonFeedback('btn-copy-code', '✅ Código Copiado!');
    }
}

function downloadCurrentCode() {
    const codeText = getCodeLinesForMethod(currentMethod, inputArray, ramSize).join('\n') + '\n';
    const filename = getExportFilename(currentMethod);
    const blob = new Blob([codeText], { type: 'text/x-csrc;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showButtonFeedback('btn-download-code', '✅ Arquivo Baixado!');
}

// Atalhos de teclado para facilitar durante a apresentação de slides/trabalho
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        nextStep();
    } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevStep();
    } else if (e.key === 'Home') {
        e.preventDefault();
        goToStep(0);
    }
});

// Inicialização ao carregar a página
window.addEventListener('DOMContentLoaded', () => {
    renderCodePanel();
    steps = generateSimulationSteps(inputArray, currentMethod, ramSize);
    currentStepIndex = 0;
    renderCurrentStep();
});
