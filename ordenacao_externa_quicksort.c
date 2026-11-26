/* ORDENACAO EXTERNA EM C - METODO 1: QUICKSORT NA RAM + K-WAY MERGE */
#include <stdio.h>
#include <stdlib.h>

#define TAM_RAM 4       /* Capacidade maxima da Memoria RAM (M = 4) */
#define TOTAL_REG 12    /* Total de registros no disco (N = 12)     */

void trocar(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

int particionar(int *buffer, int esq, int dir) {
    int pivo = buffer[dir]; /* Pivo = ultimo elemento da particao */
    int i = esq - 1;
    int j;
    for (j = esq; j < dir; j++) {
        if (buffer[j] <= pivo) {
            i++;
            trocar(&buffer[i], &buffer[j]);
        }
    }
    trocar(&buffer[i + 1], &buffer[dir]); /* Posiciona o pivo */
    return i + 1;
}

void quicksort(int *buffer, int esq, int dir) {
    if (esq < dir) {
        int pos_pivo = particionar(buffer, esq, dir);
        quicksort(buffer, esq, pos_pivo - 1);
        quicksort(buffer, pos_pivo + 1, dir);
    }
}

/* FASE 1: Le blocos de tamanho TAM_RAM do Disco, ordena na RAM e grava Runs */
int gerarRuns(const char *arq_in) {
    FILE *entrada = fopen(arq_in, "rb");
    int *buffer;
    int num_runs = 0, lidos;
    if (!entrada) { perror("Erro ao abrir entrada"); return 0; }
    buffer = (int *)malloc(TAM_RAM * sizeof(int));
    if (!buffer) { fclose(entrada); return 0; }
    while ((lidos = (int)fread(buffer, sizeof(int), TAM_RAM, entrada)) > 0) {
        char nome_run[32];
        FILE *f_run;
        int m;
        quicksort(buffer, 0, lidos - 1);
        sprintf(nome_run, "run_%d.bin", num_runs);
        f_run = fopen(nome_run, "wb");
        if (!f_run) { free(buffer); fclose(entrada); return num_runs; }
        fwrite(buffer, sizeof(int), lidos, f_run);
        fclose(f_run);
        printf("Run %d gravada (%s): ", num_runs, nome_run);
        for (m = 0; m < lidos; m++) printf("%d ", buffer[m]);
        printf("\n");
        num_runs++;
    }
    free(buffer);
    fclose(entrada);
    return num_runs;
}

/* FASE 2: Intercalacao Balanceada de K-Caminhos (K-Way Merge) */
void intercalarRuns(const char *arq_out, int num_runs) {
    FILE **runs;
    int *cabeca, *ativa;
    FILE *saida;
    int k;
    if (num_runs <= 0) return;
    runs   = (FILE **)malloc(num_runs * sizeof(FILE *));
    cabeca = (int *)malloc(num_runs * sizeof(int));
    ativa  = (int *)malloc(num_runs * sizeof(int));
    if (!runs || !cabeca || !ativa) {
        free(runs); free(cabeca); free(ativa);
        return;
    }
    for (k = 0; k < num_runs; k++) {
        char nome[32];
        sprintf(nome, "run_%d.bin", k);
        runs[k] = fopen(nome, "rb");
        ativa[k] = (runs[k] && fread(&cabeca[k], sizeof(int), 1, runs[k]) == 1);
    }
    saida = fopen(arq_out, "wb");
    if (!saida) {
        for (k = 0; k < num_runs; k++) if (runs[k]) fclose(runs[k]);
        free(runs); free(cabeca); free(ativa);
        return;
    }
    while (1) {
        int menor_val = 0, run_vencedora = -1;
        for (k = 0; k < num_runs; k++) {
            if (ativa[k] && (run_vencedora == -1 || cabeca[k] < menor_val)) {
                menor_val = cabeca[k];
                run_vencedora = k;
            }
        }
        if (run_vencedora == -1) break; /* Fim da intercalacao */
        fwrite(&menor_val, sizeof(int), 1, saida);
        if (fread(&cabeca[run_vencedora], sizeof(int), 1, runs[run_vencedora]) != 1)
            ativa[run_vencedora] = 0; /* Run esgotada (EOF) */
    }
    fclose(saida);
    for (k = 0; k < num_runs; k++) {
        char nome[32];
        if (runs[k]) fclose(runs[k]);
        sprintf(nome, "run_%d.bin", k);
        remove(nome);
    }
    free(runs);
    free(cabeca);
    free(ativa);
}

int main(void) {
    int dados[TOTAL_REG] = {45, 12, 78, 23, 89, 34, 15, 67, 51, 8, 92, 29};
    FILE *f_in, *f_out;
    int num_runs, val, i;

    f_in = fopen("entrada.bin", "wb");
    if (!f_in) { perror("Erro ao criar entrada.bin"); return 1; }
    fwrite(dados, sizeof(int), TOTAL_REG, f_in);
    fclose(f_in);

    printf("=== ORDENACAO EXTERNA EM C (QUICKSORT + K-WAY MERGE) ===\n");
    printf("Entrada no disco (entrada.bin): ");
    for (i = 0; i < TOTAL_REG; i++) printf("%d ", dados[i]);
    printf("\n\n--- FASE 1: Geracao das Runs (M = %d na RAM) ---\n", TAM_RAM);

    num_runs = gerarRuns("entrada.bin");
    intercalarRuns("saida.bin", num_runs);

    printf("\n--- FASE 2: Arquivo Final Ordenado (saida.bin) ---\n");
    f_out = fopen("saida.bin", "rb");
    if (!f_out) { perror("Erro ao ler saida.bin"); return 1; }
    while (fread(&val, sizeof(int), 1, f_out) == 1) printf("%d ", val);
    printf("\n");
    fclose(f_out);
    return 0;
}
