"use strict";
define( [ 'ojs/ojcore', 'knockout', 'jquery',   'ojs/ojknockout' ],

function ( oj, ko, $ ) {

	var	TARGET_BLANK = "_blank";
	var textStatus, errorThrown;
	
	$.ajaxSetup({cache:false});

	//app AJAX Functions
	var app = {
			ajax : function ( type, url, done, data, datatype, contentType, headers, sync, fail ) {
				var async = true;
				if ( typeof(sync) == "boolean" ) {
					async = sync;
				}
				$.ajax( {
					xhrFields : function () {
						withCredentials: ( async ) ? false : true;
					},
					beforeSend : function ( xhr ) {
						xhr.setRequestHeader( 'jSessionIDHeader', sessionStorage.getItem( 'jSessionIDHeader' ) );
						if (localStorage.getItem('token')) {
							xhr.setRequestHeader('Authorization', 'Bearer ' + localStorage.getItem('token'));
						}
					},
					async : async,
					crossDomain : false,
					type : ( type ) ? type : "GET",
					dataType : datatype,
					data : data,
					url : url,
					contentType : contentType,
					headers : headers
				} ).done( function (  data, textStatus, request ){
					   done(data, request); })
					.fail( function ( jqXHR, textStatus ) {
						if ( typeof fail === "function" ) {
							fail( jqXHR, textStatus );
							return;
						}
						if ( 200 == jqXHR.status ) {
							 done(jqXHR); // when status is 202 accepted
						}
						else if ( 0 !== jqXHR.status ) {
							console.error( "AJAX Error (" + jqXHR.status + "):", jqXHR.responseText || jqXHR.statusText );
							if ( typeof done === "function" ) {
								done( jqXHR );
							}
						}
					} );
			},
			getJSON: function (url)  {
				 var jsonResponse = undefined;   
				 $.ajaxSetup({
				        async: false
				    });

				    $.getJSON( url, function(response) {
				    	jsonResponse = response;
					});

				    $.ajaxSetup({
				        async: true
				    });
				    return jsonResponse;
			},
		};
		return app;
	} );
