/*
 * ============================================================================
 * TRABALHO: ORDENAÇÃO EXTERNA EM C (EXTERNAL SORTING)
 * Métodos de Ordenação em Memória Principal (RAM): QuickSort e HeapSort
 * Fase de Fusão: Intercalação Balanceada de K-Caminhos (K-Way Merge)
 * ============================================================================
 */

#include <stdio.h>
#include <stdlib.h>
#include <limits.h>

#define TAM_RAM 4       /* Capacidade máxima da Memória RAM (M registros) */
#define TOTAL_REG 12    /* Total de registros no arquivo de entrada (N)   */

/* Função auxiliar para trocar dois elementos na RAM */
void trocar(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/* ============================================================================
 * MÉTODO 1: QUICKSORT (Ordenação Interna do Buffer na RAM)
 * ============================================================================ */
int particionar(int *buffer, int esq, int dir) {
    int pivo = buffer[dir]; /* Escolhe o último elemento como pivô */
    int i = esq - 1;

    for (int j = esq; j < dir; j++) {
        if (buffer[j] <= pivo) {
            i++;
            trocar(&buffer[i], &buffer[j]);
        }
    }
    trocar(&buffer[i + 1], &buffer[dir]);
    return (i + 1);
}

void quicksort(int *buffer, int esq, int dir) {
    if (esq < dir) {
        int pos_pivo = particionar(buffer, esq, dir);
        quicksort(buffer, esq, pos_pivo - 1);
        quicksort(buffer, pos_pivo + 1, dir);
    }
}

/* ============================================================================
 * MÉTODO 2: HEAPSORT (Ordenação Interna do Buffer na RAM)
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
    /* 1. Constrói o Max-Heap (reorganiza o buffer) */
    for (int i = n / 2 - 1; i >= 0; i--) {
        heapify(buffer, n, i);
    }
    /* 2. Extrai um por um o maior elemento (raiz) do Heap */
    for (int fim = n - 1; fim > 0; fim--) {
        trocar(&buffer[0], &buffer[fim]);
        heapify(buffer, fim, 0);
    }
}

/* ============================================================================
 * FASE 1 DA ORDENAÇÃO EXTERNA: GERAÇÃO DAS PARTIÇÕES ORDENADAS (RUNS)
 * Lê blocos de tamanho M do disco, ordena na RAM e grava em arquivos temp
 * ============================================================================ */
int gerarRuns(const char *arq_entrada, int tam_ram, int usar_heapsort) {
    FILE *entrada = fopen(arq_entrada, "rb");
    if (!entrada) {
        perror("Erro ao abrir arquivo de entrada");
        exit(EXIT_FAILURE);
    }

    int *buffer = (int *)malloc(tam_ram * sizeof(int));
    int num_runs = 0;
    size_t lidos;

    /* Lê até 'tam_ram' registros por vez do Disco para a RAM */
    while ((lidos = fread(buffer, sizeof(int), tam_ram, entrada)) > 0) {
        /* Ordena o bloco na Memória Principal (RAM) */
        if (usar_heapsort) {
            heapsort(buffer, (int)lidos);
        } else {
            quicksort(buffer, 0, (int)lidos - 1);
        }

        /* Grava o bloco ordenado em um arquivo temporário (Run) no Disco */
        char nome_run[32];
        sprintf(nome_run, "run_%d.bin", num_runs);
        FILE *f_run = fopen(nome_run, "wb");
        fwrite(buffer, sizeof(int), lidos, f_run);
        fclose(f_run);

        num_runs++;
    }

    free(buffer);
    fclose(entrada);
    return num_runs;
}

/* ============================================================================
 * FASE 2 DA ORDENAÇÃO EXTERNA: INTERCALAÇÃO DE K-CAMINHOS (K-WAY MERGE)
 * Lê o menor elemento disponível entre todas as Runs e grava na saída final
 * ============================================================================ */
void intercalarRuns(const char *arq_saida, int num_runs) {
    FILE **runs = (FILE **)malloc(num_runs * sizeof(FILE *));
    int *cabeca = (int *)malloc(num_runs * sizeof(int));
    int *ativa  = (int *)malloc(num_runs * sizeof(int));

    /* Abre todas as Runs e carrega o 1º elemento de cada uma para a RAM */
    for (int k = 0; k < num_runs; k++) {
        char nome_run[32];
        sprintf(nome_run, "run_%d.bin", k);
        runs[k] = fopen(nome_run, "rb");
        if (fread(&cabeca[k], sizeof(int), 1, runs[k]) == 1) {
            ativa[k] = 1;
        } else {
            ativa[k] = 0;
        }
    }

    FILE *saida = fopen(arq_saida, "wb");

    /* Intercala até que todas as Runs cheguem ao fim (EOF) */
    while (1) {
        int menor_val = INT_MAX;
        int run_vencedora = -1;

        /* Busca o menor elemento atualmente nos buffers de entrada da RAM */
        for (int k = 0; k < num_runs; k++) {
            if (ativa[k] && cabeca[k] < menor_val) {
                menor_val = cabeca[k];
                run_vencedora = k;
            }
        }

        if (run_vencedora == -1) break; /* Todas as Runs terminaram */

        /* Escreve o menor elemento no arquivo final ordenado no Disco */
        fwrite(&menor_val, sizeof(int), 1, saida);

        /* Avança a leitura na Run vencedora buscando o próximo elemento */
        if (fread(&cabeca[run_vencedora], sizeof(int), 1, runs[run_vencedora]) != 1) {
            ativa[run_vencedora] = 0; /* Run chegou ao EOF */
        }
    }

    /* Fecha e remove os arquivos temporários das Runs */
    for (int k = 0; k < num_runs; k++) {
        fclose(runs[k]);
        char nome_run[32];
        sprintf(nome_run, "run_%d.bin", k);
        remove(nome_run);
    }

    free(runs);
    free(cabeca);
    free(ativa);
    fclose(saida);
}

/* ============================================================================
 * FUNÇÃO PRINCIPAL DE DEMONSTRAÇÃO
 * ============================================================================ */
int main(void) {
    int dados[TOTAL_REG] = {45, 12, 78, 23, 89, 34, 15, 67, 51, 8, 92, 29};

    /* Cria arquivo binário de entrada no disco */
    FILE *f = fopen("entrada.bin", "wb");
    fwrite(dados, sizeof(int), TOTAL_REG, f);
    fclose(f);

    /* 0 = QuickSort na RAM | 1 = HeapSort na RAM */
    int usar_heapsort = 0;

    int total_runs = gerarRuns("entrada.bin", TAM_RAM, usar_heapsort);
    intercalarRuns("saida.bin", total_runs);

    /* Exibe resultado final lido do disco */
    FILE *out = fopen("saida.bin", "rb");
    int val;
    printf("Arquivo Final Ordenado no Disco (saida.bin):\n");
    while (fread(&val, sizeof(int), 1, out) == 1) {
        printf("%d ", val);
    }
    printf("\n");
    fclose(out);

    return 0;
}
