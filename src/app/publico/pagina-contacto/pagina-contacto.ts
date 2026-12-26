import { TrHorarioPipe, TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, inject } from '@angular/core';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { enlaceFacebook, enlaceInstagram, enlaceMapa, enlaceWhatsapp, soloDigitos } from '../../nucleo/utilidades';

/** Horarios, dirección con link a Google Maps, WhatsApp, redes y preguntas frecuentes. */
@Component({
  selector: 'app-pagina-contacto',
  imports: [TrPipe, TrHorarioPipe],
  templateUrl: './pagina-contacto.html',
  styleUrl: './pagina-contacto.scss',
})
export class PaginaContacto {
  protected readonly actual = inject(NegocioActual);

  protected readonly enlaces = computed(() => {
    const n = this.actual.negocio();
    if (!n) return null;
    return {
      mapa: enlaceMapa(n),
      whatsapp: n.whatsapp ? enlaceWhatsapp(n.whatsapp, tr('¡Hola! Vi la página de {x}.', { x: this.actual.nombre() })) : '',
      telefono: n.telefono ? `tel:${soloDigitos(n.telefono)}` : '',
      instagram: enlaceInstagram(n.instagram),
      facebook: enlaceFacebook(n.facebook),
    };
  });
}
