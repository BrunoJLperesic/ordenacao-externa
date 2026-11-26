/*
 * ============================================================================
 * TRABALHO: ORDENACAO EXTERNA EM C (EXTERNAL SORTING)
 * Metodos de Ordenacao em Memoria Principal (RAM): QuickSort e HeapSort
 * Fase de Fusao: Intercalacao Balanceada de K-Caminhos (K-Way Merge)
 * Compativel com C89/C99/C11 (gcc) e C++ (g++ / Dev-C++)
 * ============================================================================
 */

#include <stdio.h>
#include <stdlib.h>

#define TAM_RAM 4       /* Capacidade maxima da Memoria RAM (M registros) */
#define TOTAL_REG 12    /* Total de registros no arquivo de entrada (N)   */

/* Funcao auxiliar para trocar dois elementos na RAM */
void trocar(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/* ============================================================================
 * METODO 1: QUICKSORT (Ordenacao Interna do Buffer na RAM)
 * ============================================================================ */
int particionar(int *buffer, int esq, int dir) {
    int pivo = buffer[dir]; /* Escolhe o ultimo elemento como pivo */
    int i = esq - 1;
    int j;

    for (j = esq; j < dir; j++) {
        if (buffer[j] <= pivo) {
            i++;
            trocar(&buffer[i], &buffer[j]);
        }
    }
    trocar(&buffer[i + 1], &buffer[dir]);
    return i + 1;
}

void quicksort(int *buffer, int esq, int dir) {
    if (esq < dir) {
        int pos_pivo = particionar(buffer, esq, dir);
        quicksort(buffer, esq, pos_pivo - 1);
        quicksort(buffer, pos_pivo + 1, dir);
    }
}

/* ============================================================================
 * METODO 2: HEAPSORT (Ordenacao Interna do Buffer na RAM)
 * ============================================================================ */
void heapify(int *buffer, int n, int i) {
    int maior = i;          /* Inicializa o maior como raiz */
    int esq = 2 * i + 1;    /* Filho da esquerda            */
    int dir = 2 * i + 2;    /* Filho da direita             */

    if (esq < n && buffer[esq] > buffer[maior])
        maior = esq;

    if (dir < n && buffer[dir] > buffer[maior])
        maior = dir;

    if (maior != i) {
        trocar(&buffer[i], &buffer[maior]);
        heapify(buffer, n, maior);
    }
}

void heapsort(int *buffer, int n) {
    int i, fim;

    /* 1. Constroi o Max-Heap (reorganiza o buffer em arvore) */
    for (i = n / 2 - 1; i >= 0; i--) {
        heapify(buffer, n, i);
    }
    /* 2. Extrai um por um o maior elemento (raiz) do Heap */
    for (fim = n - 1; fim > 0; fim--) {
        trocar(&buffer[0], &buffer[fim]);
        heapify(buffer, fim, 0);
    }
}

/* ============================================================================
 * FASE 1 DA ORDENACAO EXTERNA: GERACAO DAS PARTICOES ORDENADAS (RUNS)
 * Le blocos de tamanho M do disco, ordena na RAM e grava em arquivos temp
 * ============================================================================ */
int gerarRuns(const char *arq_entrada, int tam_ram, int usar_heapsort) {
    FILE *entrada = fopen(arq_entrada, "rb");
    int *buffer;
    int num_runs = 0;
    int lidos;

    if (!entrada) {
        perror("Erro ao abrir arquivo de entrada");
        exit(EXIT_FAILURE);
    }

    buffer = (int *)malloc(tam_ram * sizeof(int));
    if (!buffer) {
        perror("Erro ao alocar buffer na RAM");
        fclose(entrada);
        exit(EXIT_FAILURE);
    }

    /* Le ate 'tam_ram' registros por vez do Disco para a RAM */
    while ((lidos = (int)fread(buffer, sizeof(int), tam_ram, entrada)) > 0) {
        char nome_run[32];
        FILE *f_run;
        int m;

        /* Ordena o bloco na Memoria Principal (RAM) */
        if (usar_heapsort) {
            heapsort(buffer, lidos);
        } else {
            quicksort(buffer, 0, lidos - 1);
        }

        /* Grava o bloco ordenado em um arquivo temporario (Run) no Disco */
        sprintf(nome_run, "run_%d.bin", num_runs);
        f_run = fopen(nome_run, "wb");
        if (!f_run) {
            perror("Erro ao criar arquivo temporario de Run");
            free(buffer);
            fclose(entrada);
            exit(EXIT_FAILURE);
        }
        fwrite(buffer, sizeof(int), lidos, f_run);
        fclose(f_run);

        printf("Run %d gravada (%s): ", num_runs, nome_run);
        for (m = 0; m < lidos; m++) {
            printf("%d ", buffer[m]);
        }
        printf("\n");

        num_runs++;
    }

    free(buffer);
    fclose(entrada);
    return num_runs;
}

/* ============================================================================
 * FASE 2 DA ORDENACAO EXTERNA: INTERCALACAO DE K-CAMINHOS (K-WAY MERGE)
 * Le o menor elemento disponivel entre todas as Runs e grava na saida final
 * ============================================================================ */
void intercalarRuns(const char *arq_saida, int num_runs) {
    FILE **runs;
    int *cabeca;
    int *ativa;
    FILE *saida;
    int k;

    if (num_runs <= 0) return;

    runs   = (FILE **)malloc(num_runs * sizeof(FILE *));
    cabeca = (int *)malloc(num_runs * sizeof(int));
    ativa  = (int *)malloc(num_runs * sizeof(int));
    if (!runs || !cabeca || !ativa) {
        perror("Erro de alocacao na intercalacao");
        free(runs);
        free(cabeca);
        free(ativa);
        exit(EXIT_FAILURE);
    }

    /* Abre todas as Runs e carrega o 1o elemento de cada uma para a RAM */
    for (k = 0; k < num_runs; k++) {
        char nome_run[32];
        sprintf(nome_run, "run_%d.bin", k);
        runs[k] = fopen(nome_run, "rb");
        if (runs[k] && fread(&cabeca[k], sizeof(int), 1, runs[k]) == 1) {
            ativa[k] = 1;
        } else {
            ativa[k] = 0;
        }
    }

    saida = fopen(arq_saida, "wb");
    if (!saida) {
        perror("Erro ao criar arquivo final de saida");
        for (k = 0; k < num_runs; k++) {
            if (runs[k]) fclose(runs[k]);
        }
        free(runs);
        free(cabeca);
        free(ativa);
        exit(EXIT_FAILURE);
    }

    /* Intercala ate que todas as Runs cheguem ao fim (EOF) */
    while (1) {
        int menor_val = 0;
        int run_vencedora = -1;

        /* Busca o menor elemento atualmente nos buffers de entrada da RAM */
        for (k = 0; k < num_runs; k++) {
            if (ativa[k] && (run_vencedora == -1 || cabeca[k] < menor_val)) {
                menor_val = cabeca[k];
                run_vencedora = k;
            }
        }

        if (run_vencedora == -1) break; /* Todas as Runs terminaram */

        /* Escreve o menor elemento no arquivo final ordenado no Disco */
        fwrite(&menor_val, sizeof(int), 1, saida);

        /* Avanca a leitura na Run vencedora buscando o proximo elemento */
        if (fread(&cabeca[run_vencedora], sizeof(int), 1, runs[run_vencedora]) != 1) {
            ativa[run_vencedora] = 0; /* Run chegou ao EOF */
        }
    }

    fclose(saida);

    /* Fecha e remove os arquivos temporarios das Runs */
    for (k = 0; k < num_runs; k++) {
        char nome_run[32];
        if (runs[k]) fclose(runs[k]);
        sprintf(nome_run, "run_%d.bin", k);
        remove(nome_run);
    }

    free(runs);
    free(cabeca);
    free(ativa);
}

/* ============================================================================
 * FUNCAO PRINCIPAL DE DEMONSTRACAO
 * ============================================================================ */
int main(void) {
    int dados[TOTAL_REG] = {45, 12, 78, 23, 89, 34, 15, 67, 51, 8, 92, 29};
    FILE *f;
    FILE *out;
    int usar_heapsort;
    int total_runs;
    int val;
    int i;

    /* Cria arquivo binario de entrada no disco */
    f = fopen("entrada.bin", "wb");
    if (!f) {
        perror("Erro ao criar entrada.bin");
        return 1;
    }
    fwrite(dados, sizeof(int), TOTAL_REG, f);
    fclose(f);

    /* 0 = QuickSort na RAM | 1 = HeapSort na RAM */
    usar_heapsort = 0;

    printf("=== ORDENACAO EXTERNA EM C (%s + K-WAY MERGE) ===\n",
           usar_heapsort ? "HEAPSORT" : "QUICKSORT");
    printf("Entrada no disco (entrada.bin): ");
    for (i = 0; i < TOTAL_REG; i++) {
        printf("%d ", dados[i]);
    }
    printf("\n\n--- FASE 1: Geracao das Runs (M = %d na RAM) ---\n", TAM_RAM);

    total_runs = gerarRuns("entrada.bin", TAM_RAM, usar_heapsort);
    intercalarRuns("saida.bin", total_runs);

    /* Exibe resultado final lido do disco */
    printf("\n--- FASE 2: Arquivo Final Ordenado (saida.bin) ---\n");
    out = fopen("saida.bin", "rb");
    if (!out) {
        perror("Erro ao abrir saida.bin");
        return 1;
    }
    while (fread(&val, sizeof(int), 1, out) == 1) {
        printf("%d ", val);
    }
    printf("\n");
    fclose(out);

    return 0;
}
