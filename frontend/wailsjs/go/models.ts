export namespace app {
	
	export class SearchSession {
	    query: string;
	    items: youtube.Item[];
	    nextPageToken: string;
	    sortNewestFirst: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SearchSession(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.query = source["query"];
	        this.items = this.convertValues(source["items"], youtube.Item);
	        this.nextPageToken = source["nextPageToken"];
	        this.sortNewestFirst = source["sortNewestFirst"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace storage {
	
	export class HistoryEntry {
	    id: number;
	    query: string;
	    createdAt: string;
	
	    static createFrom(source: any = {}) {
	        return new HistoryEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.query = source["query"];
	        this.createdAt = source["createdAt"];
	    }
	}

}

export namespace updater {
	
	export class Info {
	    currentVersion: string;
	    latestVersion: string;
	    assetName: string;
	    downloadURL: string;
	    hasUpdate: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Info(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.currentVersion = source["currentVersion"];
	        this.latestVersion = source["latestVersion"];
	        this.assetName = source["assetName"];
	        this.downloadURL = source["downloadURL"];
	        this.hasUpdate = source["hasUpdate"];
	    }
	}

}

export namespace youtube {
	
	export class Item {
	    id: string;
	    kind: string;
	    title: string;
	    channelId: string;
	    channelName: string;
	    thumbnail: string;
	    duration: string;
	    publishedAt: string;
	
	    static createFrom(source: any = {}) {
	        return new Item(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.kind = source["kind"];
	        this.title = source["title"];
	        this.channelId = source["channelId"];
	        this.channelName = source["channelName"];
	        this.thumbnail = source["thumbnail"];
	        this.duration = source["duration"];
	        this.publishedAt = source["publishedAt"];
	    }
	}
	export class SearchResult {
	    items: Item[];
	    nextPageToken: string;
	
	    static createFrom(source: any = {}) {
	        return new SearchResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], Item);
	        this.nextPageToken = source["nextPageToken"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

