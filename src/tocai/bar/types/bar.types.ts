export interface Bar {
    uuid: string;
    owner: string;
    name: string;
    cnpj: string;
    latitude: number;
    longitude: number;
    address: string;
    password: string;
    email: string;
}

export interface BarShow {
    uuid: string;
    bar_uuid: string;
    singer_uuid: string;
    date: string;
    mode: string;
    hype_limit: string;
    email: string;
    is_finished: boolean;
    code: string;
}

export interface RegisterShowInput {
    singer_uuid: string;
    date: string;
    mode: string;
    hype_limit: string;
    email?: string;
    code?: string;
}