import { motion } from 'framer-motion';
import GuestLayout from '../../components/feature/GuestLayout';

const AboutPage = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  };

  return (
    <GuestLayout>
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative pt-32 pb-24 bg-gradient-to-br from-ocean to-aqua overflow-hidden"
      >
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '40px 40px'
          }}></div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative max-w-7xl mx-auto px-6 text-center"
        >
          <h1 className="font-serif font-bold text-white text-6xl mb-6">About Us</h1>
          <p className="text-white/90 text-xl max-w-3xl mx-auto">
            Serving the community with reliable water management solutions
          </p>
        </motion.div>
      </motion.section>

      {/* Services Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="font-serif font-bold text-ocean text-5xl mb-4">Our Services</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Comprehensive water management solutions for the community
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {[
              { icon: 'ri-drop-line', title: 'Water Supply', desc: 'Reliable 24/7 water distribution' },
              { icon: 'ri-file-list-3-line', title: 'Incident Reports', desc: 'Quick and easy issue reporting' },
              { icon: 'ri-tools-line', title: 'Maintenance', desc: 'Regular system maintenance' },
              { icon: 'ri-customer-service-2-line', title: 'Support', desc: 'Dedicated customer service' },
            ].map((service, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2 cursor-pointer"
              >
                <div className="w-16 h-16 flex items-center justify-center bg-aqua text-white rounded-2xl mx-auto mb-4">
                  <i className={`${service.icon} text-3xl`}></i>
                </div>
                <h3 className="font-bold text-ocean text-xl mb-2">{service.title}</h3>
                <p className="text-gray-600 text-sm">{service.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Overview Section */}
      <section className="py-20 bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            <motion.div
              variants={itemVariants}
              className="bg-white rounded-3xl p-10 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 flex items-center justify-center bg-aqua/10 rounded-2xl mb-6">
                <i className="ri-eye-line text-aqua text-3xl"></i>
              </div>
              <h2 className="font-serif font-bold text-ocean text-3xl mb-4">Our Vision</h2>
              <div className="relative">
                <i className="ri-double-quotes-l text-6xl text-aqua/10 absolute -top-4 -left-2"></i>
                <p className="text-gray-700 text-lg leading-relaxed relative z-10">
                  To be the most trusted and efficient water utility provider in the region, delivering sustainable water solutions that enhance the quality of life for every member of our community while protecting our precious water resources for future generations.
                </p>
              </div>
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="bg-white rounded-3xl p-10 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 flex items-center justify-center bg-aqua/10 rounded-2xl mb-6">
                <i className="ri-flag-fill text-aqua text-3xl"></i>
              </div>
              <h2 className="font-serif font-bold text-ocean text-3xl mb-4">Our Mission</h2>
              <div className="relative">
                <i className="ri-double-quotes-l text-6xl text-aqua/10 absolute -top-4 -left-2"></i>
                <p className="text-gray-700 text-lg leading-relaxed relative z-10">
                  To provide reliable, safe, and affordable water services through innovative technology, professional management, and responsive customer service. We are committed to maintaining the highest standards of water quality and operational excellence.
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Contact Section */}
      <motion.section
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6 }}
        className="py-20 bg-gradient-to-br from-ocean to-aqua"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="font-serif font-bold text-white text-5xl mb-6 text-center"
            >
              Get in Touch
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-white/90 text-lg mb-12 text-center"
            >
              Have questions or need assistance? Our team is here to help you with all your water service needs.
            </motion.p>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 md:grid-cols-2 gap-8"
            >
              <motion.div variants={itemVariants} className="flex items-start gap-4">
                <div className="w-12 h-12 flex items-center justify-center bg-aqua/20 rounded-xl flex-shrink-0">
                  <i className="ri-map-pin-line text-white text-xl"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Office Address</h3>
                  <p className="text-white/80">Looc, Villanueva, Misamis Oriental, Philippines</p>
                </div>
              </motion.div>

              <motion.div variants={itemVariants} className="flex items-start gap-4">
                <div className="w-12 h-12 flex items-center justify-center bg-aqua/20 rounded-xl flex-shrink-0">
                  <i className="ri-phone-line text-white text-xl"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Phone Number</h3>
                  <p className="text-white/80">0917 162 9094</p>
                </div>
              </motion.div>

              <motion.div variants={itemVariants} className="flex items-start gap-4">
                <div className="w-12 h-12 flex items-center justify-center bg-aqua/20 rounded-xl flex-shrink-0">
                  <i className="ri-mail-line text-white text-xl"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Email Address</h3>
                  <p className="text-white/80">villanuevawaterworks@gmail.com</p>
                </div>
              </motion.div>

              <motion.div variants={itemVariants} className="flex items-start gap-4">
                <div className="w-12 h-12 flex items-center justify-center bg-aqua/20 rounded-xl flex-shrink-0">
                  <i className="ri-time-line text-white text-xl"></i>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Office Hours</h3>
                  <p className="text-white/80">Monday - Friday: 8:00 AM - 5:00 PM</p>
                </div>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex justify-center gap-4 mt-12"
            >
              <a href="https://www.facebook.com/VillanuevaWaterworks" className="w-12 h-12 flex items-center justify-center bg-aqua hover:bg-aqua-light rounded-xl transition-colors duration-300 cursor-pointer">
                <i className="ri-facebook-fill text-white text-xl"></i>
              </a>
              <a href="mailto:villanuevawaterworks@gmail.com" className="w-12 h-12 flex items-center justify-center bg-aqua hover:bg-aqua-light rounded-xl transition-colors duration-300 cursor-pointer">
                <i className="ri-mail-line text-white text-xl"></i>
              </a>
            </motion.div>
          </div>
        </div>
      </motion.section>
    </GuestLayout>
  );
};

export default AboutPage;
